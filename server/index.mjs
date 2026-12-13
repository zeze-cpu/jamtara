import 'dotenv/config';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { DOCUMENT_UPLOAD_DIR, JamtaraStore } from './store.mjs';
import { createOfficeRouter } from './office-routes.mjs';
import { createIceServerConfig } from './ice-servers.mjs';
import { createLoginGuard } from './login-throttle.mjs';
import { createLoginHandler } from './login-route.mjs';
import {
  attachMeetingWebSocket,
  closeMeetingRoom,
  getMeetingParticipantCount,
} from './ws-meeting.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 4000);

const app = express();
const store = new JamtaraStore();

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

const allowedOrigins = new Set(
  (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
);
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin));
  },
}));
app.use(express.json({ limit: '2mb' }));

async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : '';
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
  })
);

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: store.sanitizeUser(req.sessionInfo.user) });
});

app.post('/api/auth/logout', requireAuth, async (req, res, next) => {
  try {
    await store.logout(req.token);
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
    const workspace = await store.getRoomWorkspace(req.sessionInfo, roomId);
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
    const { roomId } = req.params;
    const { currentPassword, newPassword } = req.body || {};
    const result = await store.changeRoomPassword(
      req.sessionInfo,
      roomId,
      currentPassword,
      newPassword
    );
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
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
    if (!req.body?.clientName) {
      return res.status(400).json({ error: 'Nama klien wajib diisi.' });
    }
    if (req.body.teamMembers !== undefined && (
      !Array.isArray(req.body.teamMembers) ||
      req.body.teamMembers.length > 30 ||
      req.body.teamMembers.some((member) => typeof member !== 'string' || member.trim().length > 120)
    )) {
      return res.status(400).json({ error: 'Daftar tim penanganan tidak valid.' });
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
    const allowedStatuses = new Set([
      'Konsultasi Awal',
      'Pengumpulan Bukti',
      'Mediasi',
      'Sidang Pembuktian',
      'Finalisasi Kontrak',
      'Putusan / Selesai',
    ]);
    if (!allowedStatuses.has(status)) {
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
    if (!String(payload.caseNumber || '').trim() || !String(payload.clientName || '').trim()) {
      return res.status(400).json({ error: 'Nomor perkara dan nama klien wajib diisi.' });
    }
    /** @type {[string, number, string][]} */
    const fieldLimits = [
      ['caseNumber', 120, 'Nomor perkara'],
      ['clientName', 180, 'Nama klien'],
      ['opposingParty', 180, 'Pihak lawan'],
      ['category', 120, 'Jenis perkara'],
      ['court', 150, 'Pengadilan'],
      ['status', 80, 'Status perkara'],
      ['nextHearingDate', 32, 'Tanggal sidang'],
      ['disputeValue', 80, 'Nilai sengketa'],
      ['summary', 1000, 'Uraian perkara'],
    ];
    for (const [field, maxLength, label] of fieldLimits) {
      if (String(payload[field] || '').length > maxLength) {
        return res.status(400).json({ error: `${label} maksimal ${maxLength} karakter.` });
      }
    }
    if (payload.teamMembers !== undefined && (
      !Array.isArray(payload.teamMembers) ||
      payload.teamMembers.length > 30 ||
      payload.teamMembers.some((member) => typeof member !== 'string' || member.trim().length > 120)
    )) {
      return res.status(400).json({ error: 'Daftar tim penanganan tidak valid.' });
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
    const { reviewStatus, headLawyerNote } = req.body || {};
    const updated = await store.reviewDraft(
      req.params.draftId,
      reviewStatus || 'Disetujui',
      headLawyerNote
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
    const overview = await store.getHeadOverview();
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
const server = http.createServer(app);
attachMeetingWebSocket(server, {
  authenticate: (token) => store.getSession(token),
  getMeeting: (meetingId) => store.getMeetingRoom(meetingId),
  canJoinMeeting: (sessionInfo, meeting) => store.canAccessMeetingRoom(sessionInfo, meeting),
});

server.listen(PORT, () => {
  console.log(`[Jamtara Office API & Meeting WS] running on http://localhost:${PORT} (MySQL: jamtara_office)`);
});
