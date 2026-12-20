import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { DOCUMENT_UPLOAD_DIR, JamtaraStore } from './store.mjs';
import { createOfficeRouter } from './office-routes.mjs';
import { createIceServerConfig } from './ice-servers.mjs';
import {
  createLoginGuard,
  createRateLimiter,
  formatRetryAfter,
} from './login-throttle.mjs';
import { createLoginHandler } from './login-route.mjs';
import { createOriginPolicy } from './origin-policy.mjs';
import {
  getSessionTokenFromCookie,
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from './http-cookie.mjs';
import {
  attachMeetingWebSocket,
  closeMeetingRoom,
  getMeetingParticipantCount,
} from './ws-meeting.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

const app = express();
const store = new JamtaraStore();

// Header keamanan dasar (audit P1). CSP hanya dipasang di produksi karena
// halaman dikembangkan lewat server Vite (bukan Express) saat `npm run dev`.
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), display-capture=(self), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "media-src 'self' blob:",
        "worker-src 'self' blob:",
        "connect-src 'self' ws: wss:",
        "navigate-to 'self' blob:",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join('; ')
    );
  }
  next();
});

// Nilai env yang tidak valid diabaikan agar salah ketik tidak menjatuhkan server;
// batasnya tetap memakai bawaan yang aman.
function positiveIntFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number(raw);
  if (!Number.isInteger(parsed) || parsed < 1) {
    console.warn(`[login] ${name}="${raw}" bukan bilangan bulat positif; memakai ${fallback}.`);
    return fallback;
  }
  return parsed;
}

// Alamat loopback tidak dihitung per-IP secara bawaan. Di balik proxy (termasuk
// proxy Vite saat `npm run dev`) seluruh permintaan datang dari loopback, jadi
// menghitungnya justru mengunci semua orang sekaligus setelah 30 salah sandi.
// Batas per-akun tetap berjalan dan itulah pertahanan utama brute-force.
const loginGuard = createLoginGuard({
  maxIpFailures: positiveIntFromEnv('LOGIN_MAX_IP_FAILURES', 30),
  maxAccountFailures: positiveIntFromEnv('LOGIN_MAX_ACCOUNT_FAILURES', 5),
  trustLoopback: process.env.LOGIN_TRUST_LOOPBACK !== 'false',
});

const CASE_STATUSES = new Set([
  'Konsultasi Awal',
  'Pengumpulan Bukti',
  'Mediasi',
  'Sidang Pembuktian',
  'Finalisasi Kontrak',
  'Putusan / Selesai',
]);

const CASE_FIELD_LIMITS = [
  { field: 'caseNumber', maxLength: 120, label: 'Nomor perkara' },
  { field: 'clientName', maxLength: 180, label: 'Nama klien' },
  { field: 'opposingParty', maxLength: 180, label: 'Pihak lawan' },
  { field: 'category', maxLength: 120, label: 'Jenis perkara' },
  { field: 'court', maxLength: 150, label: 'Pengadilan' },
  { field: 'status', maxLength: 80, label: 'Status perkara' },
  { field: 'nextHearingDate', maxLength: 32, label: 'Tanggal sidang' },
  { field: 'disputeValue', maxLength: 80, label: 'Nilai sengketa' },
  { field: 'summary', maxLength: 1000, label: 'Uraian perkara' },
];

const REVIEW_STATUSES = new Set(['Draft', 'Menunggu Review', 'Disetujui', 'Revisi']);

/**
 * Validasi bersama untuk POST dan PUT perkara (audit #6 dan #9).
 * Mengembalikan pesan kesalahan, atau null bila payload valid.
 *
 * @param {any} payload
 * @param {{ requireCaseNumber?: boolean }} [options]
 * @returns {string | null}
 */
function validateCasePayload(payload, { requireCaseNumber = false } = {}) {
  const body = payload || {};
  if (requireCaseNumber && !String(body.caseNumber || '').trim()) {
    return 'Nomor perkara wajib diisi.';
  }
  if (!String(body.clientName || '').trim()) {
    return 'Nama klien wajib diisi.';
  }
  for (const { field, maxLength, label } of CASE_FIELD_LIMITS) {
    if (String(body[field] || '').length > maxLength) {
      return `${label} maksimal ${maxLength} karakter.`;
    }
  }
  const status = String(body.status || '').trim();
  if (status && !CASE_STATUSES.has(status)) {
    return 'Status perkara tidak valid.';
  }
  if (
    body.teamMembers !== undefined &&
    (!Array.isArray(body.teamMembers) ||
      body.teamMembers.length > 30 ||
      body.teamMembers.some(
        (member) => typeof member !== 'string' || member.trim().length > 120
      ))
  ) {
    return 'Daftar tim penanganan tidak valid.';
  }
  return null;
}

// Cookie sesi: HttpOnly + SameSite=Lax (audit P1 #7). Secure hanya di produksi
// karena pengembangan lokal berjalan di HTTP.
const secureCookies = process.env.NODE_ENV === 'production';
const originPolicy = createOriginPolicy({
  allowedOrigins: (process.env.CORS_ORIGIN || '').split(','),
  development: process.env.NODE_ENV === 'development',
});

// CORS ketat (audit P1 #10): origin yang tidak dikenal ditolak, bukan hanya
// diabaikan. Request tanpa Origin tetap diizinkan untuk deployment satu origin
// (browser tidak mengirim Origin pada GET same-origin), tetapi request yang
// mengubah data di produksi wajib menyertakan Origin agar permintaan lintas
// situs tidak lolos hanya karena tidak punya header itu.
app.use((req, res, next) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');

  if (origin && !originPolicy.isAllowed(origin, req)) {
    return res.status(403).json({ error: 'Origin permintaan tidak diizinkan.' });
  }
  if (!origin && process.env.NODE_ENV === 'production' &&
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return res.status(403).json({ error: 'Permintaan tanpa Origin ditolak.' });
  }

  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Document-Metadata'
    );
    res.setHeader('Access-Control-Max-Age', '600');
    return res.status(204).end();
  }

  return next();
});
app.use(express.json({ limit: '2mb' }));

// Pembatas perubahan sandi akun/ruangan (audit P1 #9). Hanya percobaan dengan
// sandi saat ini yang salah yang dihitung, agar pengguna yang baru saja salah
// ketik tidak langsung terkunci.
const passwordChangeLimiter = createRateLimiter({
  maxFailures: positiveIntFromEnv('PASSWORD_MAX_FAILURES', 5),
  windowMs: 15 * 60 * 1000,
  lockoutMs: 15 * 60 * 1000,
});

function passwordChangeKey(req) {
  return `password:${req.sessionInfo?.user?.id || 'unknown'}`;
}

function rejectIfPasswordLocked(req, res) {
  const gate = passwordChangeLimiter.check(passwordChangeKey(req));
  if (gate.allowed) return false;
  res.setHeader('Retry-After', String(Math.max(1, gate.retryAfterSeconds)));
  res.status(429).json({
    error: `Terlalu banyak percobaan ubah sandi. Coba lagi dalam ${formatRetryAfter(gate.retryAfterSeconds)}.`,
  });
  return true;
}

function recordPasswordFailure(req) {
  passwordChangeLimiter.recordFailure(passwordChangeKey(req));
}

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const bearerToken = header.startsWith('Bearer ') ? header.slice(7) : '';
    const token = bearerToken || getSessionTokenFromCookie(req.headers.cookie);
    const sessionInfo = await store.getSession(token);
    if (!sessionInfo) {
      return res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan masuk kembali.' });
    }
    req.sessionInfo = sessionInfo;
    req.token = token;
    next();
  } catch (err) {
    next(err);
  }
}

app.use('/api', createOfficeRouter({
  store,
  requireAuth,
  documentUploadDir: DOCUMENT_UPLOAD_DIR,
}));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, office: 'Kantor Hukum Jamtara', database: 'jamtara_office (MySQL)' });
});

app.post(
  '/api/auth/login',
  createLoginHandler({
    guard: loginGuard,
    authenticate: (username, password) => store.authenticate(username, password),
    onSuccess: (req, res, result) => {
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader(
        'Set-Cookie',
        serializeSessionCookie(result.token, {
          remember: Boolean(req.body?.remember),
          secure: secureCookies,
        })
      );
      // Token tidak dikirim ke JavaScript; autentikasi berikutnya memakai cookie.
      return { user: result.user };
    },
  })
);

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: store.sanitizeUser(req.sessionInfo.user) });
});

app.post('/api/auth/logout', requireAuth, async (req, res, next) => {
  try {
    await store.logout(req.token);
    res.setHeader('Set-Cookie', serializeClearedSessionCookie({ secure: secureCookies }));
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms', requireAuth, async (req, res, next) => {
  try {
    const rooms = await store.listRoomsForUser(req.sessionInfo);
    res.json({ rooms });
  } catch (err) {
    next(err);
  }
});

app.get('/api/rooms/:roomId/workspace', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
      return res.status(403).json({
        error: 'Ruang kerja terkunci. Masukkan sandi ruangan terlebih dahulu.',
        locked: true,
      });
    }
    const workspace = await store.getRoomWorkspace(req.sessionInfo, roomId, req.query);
    if (!workspace) {
      return res.status(404).json({ error: 'Ruang kerja tidak ditemukan.' });
    }
    res.json({ workspace });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/change-password', requireAuth, async (req, res, next) => {
  try {
    if (rejectIfPasswordLocked(req, res)) return;
    const { roomId } = req.params;
    const { currentPassword, newPassword } = req.body || {};
    const result = await store.changeRoomPassword(
      req.sessionInfo,
      roomId,
      currentPassword,
      newPassword
    );
    if (!result.ok) {
      if (result.reason === 'INVALID_PASSWORD') {
        recordPasswordFailure(req);
        if (rejectIfPasswordLocked(req, res)) return;
      }
      return res.status(result.status).json({ error: result.error });
    }
    passwordChangeLimiter.reset(passwordChangeKey(req));
    res.json({ ok: true, message: 'Sandi ruang kerja berhasil diperbarui.' });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/cases', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    const validationError = validateCasePayload(req.body || {});
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }
    const created = await store.addCase(req.sessionInfo, roomId, req.body);
    res.status(201).json({ caseItem: created });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/cases/:caseId', requireAuth, async (req, res, next) => {
  try {
    const caseItem = await store.getCase(req.params.caseId);
    if (!caseItem) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    if (!(await store.hasRoomAccess(req.sessionInfo, caseItem.roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }

    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    if (!CASE_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Status perkara tidak valid.' });
    }

    const updated = await store.updateCaseStatus(req.params.caseId, status);
    if (!updated) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    res.json({ caseItem: updated });
  } catch (err) {
    next(err);
  }
});

app.put('/api/cases/:caseId', requireAuth, async (req, res, next) => {
  try {
    const caseItem = await store.getCase(req.params.caseId);
    if (!caseItem) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    if (!(await store.hasRoomAccess(req.sessionInfo, caseItem.roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }

    const payload = req.body || {};
    const validationError = validateCasePayload(payload, { requireCaseNumber: true });
    if (validationError) {
      return res.status(400).json({ error: validationError });
    }

    const updated = await store.updateCase(req.sessionInfo, req.params.caseId, payload);
    if (!updated) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    res.json({ caseItem: updated });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/cases/:caseId', requireAuth, async (req, res, next) => {
  try {
    const caseItem = await store.getCase(req.params.caseId);
    if (!caseItem) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    if (!(await store.hasRoomAccess(req.sessionInfo, caseItem.roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }

    const deleted = await store.deleteCase(req.params.caseId);
    if (!deleted) return res.status(404).json({ error: 'Perkara tidak ditemukan.' });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.post('/api/drafts/:draftId/review', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Hanya Kepala Pengacara yang berwenang memberi status review berkas.' });
    }
    const { reviewStatus: rawReviewStatus, headLawyerNote } = req.body || {};
    const reviewStatus = String(rawReviewStatus || '').trim() || 'Disetujui';
    if (!REVIEW_STATUSES.has(reviewStatus)) {
      return res.status(400).json({
        error: 'Status review tidak valid. Gunakan Draft, Menunggu Review, Disetujui, atau Revisi.',
      });
    }
    const note = headLawyerNote === undefined || headLawyerNote === null
      ? ''
      : String(headLawyerNote);
    if (note.length > 20000) {
      return res.status(400).json({ error: 'Catatan Kepala Pengacara maksimal 20000 karakter.' });
    }
    const updated = await store.reviewDraft(
      req.params.draftId,
      reviewStatus,
      note
    );
    if (!updated) return res.status(404).json({ error: 'Berkas hukum tidak ditemukan.' });
    res.json({ draft: updated });
  } catch (err) {
    next(err);
  }
});

app.get('/api/head/overview', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengakses ringkasan supervisi firma.' });
    }
    const overview = await store.getHeadOverview(req.query);
    res.json({ overview });
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings/ice-servers', requireAuth, (req, res, next) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json(createIceServerConfig(req.sessionInfo.user.id));
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings', requireAuth, async (req, res, next) => {
  try {
    const list = await store.listMeetingRooms(req.sessionInfo);
    const rooms = list.map((m) => ({
      ...m,
      activeParticipants: getMeetingParticipantCount(m.id),
    }));
    res.json({ meetings: rooms });
  } catch (err) {
    next(err);
  }
});

app.post('/api/meetings', requireAuth, async (req, res, next) => {
  try {
    const title = String(req.body?.title || '').trim();
    const category = String(req.body?.category || '').trim();
    if (title.length > 200) {
      return res.status(400).json({ error: 'Judul rapat maksimal 200 karakter.' });
    }
    if (category.length > 100) {
      return res.status(400).json({ error: 'Kategori rapat maksimal 100 karakter.' });
    }
    const created = await store.createMeetingRoom(req.sessionInfo, req.body || {});
    if (!created.ok) {
      return res.status(created.status || 400).json({ error: created.error });
    }
    res.status(201).json({
      meeting: {
        ...created.meeting,
        activeParticipants: getMeetingParticipantCount(created.meeting.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings/:meetingId/invite-candidates', requireAuth, async (req, res, next) => {
  try {
    const result = await store.listMeetingInviteCandidates(req.sessionInfo, req.params.meetingId);
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    res.json({ candidates: result.candidates });
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings/:meetingId', requireAuth, async (req, res, next) => {
  try {
    const result = await store.findMeetingForSession(req.sessionInfo, req.params.meetingId);
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    res.json({
      meeting: {
        ...result.meeting,
        activeParticipants: getMeetingParticipantCount(result.meeting.id),
      },
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/meetings/:meetingId/participants', requireAuth, async (req, res, next) => {
  try {
    const result = await store.listMeetingParticipants(req.sessionInfo, req.params.meetingId);
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    res.json({ participants: result.participants });
  } catch (err) {
    next(err);
  }
});

app.post('/api/meetings/:meetingId/participants', requireAuth, async (req, res, next) => {
  try {
    const result = await store.inviteMeetingParticipant(
      req.sessionInfo,
      req.params.meetingId,
      req.body?.userId
    );
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/meetings/:meetingId/participants/:userId', requireAuth, async (req, res, next) => {
  try {
    const result = await store.removeMeetingParticipant(
      req.sessionInfo,
      req.params.meetingId,
      req.params.userId
    );
    if (!result.ok) return res.status(result.status).json({ error: result.error });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.delete('/api/meetings/:meetingId', requireAuth, async (req, res, next) => {
  try {
    const result = await store.deleteMeetingRoom(req.params.meetingId, req.sessionInfo);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    closeMeetingRoom(req.params.meetingId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error('[API Error]', err);
  if (err?.status === 413) {
    return res.status(413).json({ error: 'Ukuran file maksimal 25 MB.' });
  }
  const databaseUnavailable = [
    'ECONNREFUSED',
    'PROTOCOL_CONNECTION_LOST',
    'PROTOCOL_SEQUENCE_TIMEOUT',
    'ETIMEDOUT',
  ].includes(err?.code);
  res.status(500).json({
    error: databaseUnavailable
      ? 'Server database tidak dapat dihubungi. Pastikan MySQL di XAMPP sudah berjalan.'
      : 'Terjadi gangguan pada server. Silakan coba lagi.',
  });
});

const distDir = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/ws')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

await store.init();

// Bersihkan sesi kedaluwarsa saat mulai dan setiap jam (audit P1 #12), agar
// tabel user_sessions tidak menumpuk baris lama.
async function cleanupExpiredSessions() {
  try {
    const removed = await store.cleanupExpiredSessions();
    if (removed > 0) console.log(`[session] ${removed} sesi kedaluwarsa dibersihkan.`);
  } catch (error) {
    console.error('[session] Pembersihan sesi gagal:', error);
  }
}
await cleanupExpiredSessions();
setInterval(cleanupExpiredSessions, 60 * 60 * 1000).unref();

// Bersihkan lampiran yatim saat start dan setiap hari (audit P2).
async function cleanupDocumentUploads() {
  try {
    const result = await store.cleanupOrphanUploads();
    if (result.removed > 0) console.log(`[uploads] ${result.removed} berkas yatim dibersihkan.`);
  } catch (error) {
    console.error('[uploads] Pembersihan berkas yatim gagal:', error);
  }
}
await cleanupDocumentUploads();
setInterval(cleanupDocumentUploads, 24 * 60 * 60 * 1000).unref();

const server = http.createServer(app);
attachMeetingWebSocket(server, {
  authenticate: (token) => store.getSession(token),
  getMeeting: (meetingId) => store.getMeetingRoom(meetingId),
  canJoinMeeting: (sessionInfo, meeting) => store.canAccessMeetingRoom(sessionInfo, meeting),
  allowedOrigins: originPolicy.origins,
});

server.listen(PORT, () => {
  console.log(`[Jamtara Office API & Meeting WS] running on http://localhost:${PORT} (MySQL: jamtara_office)`);
});
