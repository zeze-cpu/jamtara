import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { DOCUMENT_UPLOAD_DIR, JamtaraStore } from './store.mjs';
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

app.post('/api/rooms/:roomId/enter', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    const { password } = req.body || {};
    const result = await store.enterRoom(req.sessionInfo, roomId, password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const workspace = await store.getRoomWorkspace(req.sessionInfo, roomId);
    res.json({
      granted: true,
      accessMode: result.accessMode,
      message: result.message,
      workspace,
    });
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

app.post('/api/rooms/:roomId/drafts', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    if (!req.body?.title || !req.body?.content) {
      return res.status(400).json({ error: 'Judul dokumen dan isi draf wajib diisi.' });
    }
    const created = await store.addDraft(req.sessionInfo, roomId, req.body);
    res.status(201).json({ draft: created });
  } catch (err) {
    next(err);
  }
});

app.post(
  '/api/rooms/:roomId/documents',
  requireAuth,
  express.raw({ type: 'application/octet-stream', limit: '25mb' }),
  async (req, res, next) => {
    let storedPath;
    try {
      const { roomId } = req.params;
      if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
        return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
      }

      let metadata;
      try {
        metadata = JSON.parse(decodeURIComponent(req.get('X-Document-Metadata') || ''));
      } catch {
        return res.status(400).json({ error: 'Informasi dokumen tidak valid.' });
      }
      if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
        return res.status(400).json({ error: 'Informasi dokumen tidak valid.' });
      }

      const file = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const originalFileName = String(metadata.fileName || '').replace(/^.*[\\/]/, '').trim();
      const extension = path.extname(originalFileName).toLowerCase();
      const allowedExtensions = new Set(['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png']);
      const title = String(metadata.title || '').trim();
      const docType = String(metadata.docType || '').trim();
      const caseId = String(metadata.caseId || '').trim();
      const documentDate = String(metadata.documentDate || '').trim();
      const description = String(metadata.description || '').trim();
      const accessLevel = String(metadata.accessLevel || '').trim();
      const parsedDocumentDate = new Date(`${documentDate}T00:00:00Z`);

      if (!title || title.length > 220 || !docType || docType.length > 100 || !caseId) {
        return res.status(400).json({ error: 'Perkara, jenis, dan judul dokumen wajib diisi.' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(documentDate) ||
          Number.isNaN(parsedDocumentDate.getTime()) ||
          parsedDocumentDate.toISOString().slice(0, 10) !== documentDate) {
        return res.status(400).json({ error: 'Tanggal dokumen tidak valid.' });
      }
      if (!originalFileName || originalFileName.length > 255 || !allowedExtensions.has(extension)) {
        return res.status(400).json({ error: 'Format file harus PDF, DOC, DOCX, JPG, atau PNG.' });
      }
      if (!file.length) {
        return res.status(400).json({ error: 'File dokumen wajib dipilih.' });
      }
      if (description.length > 500) {
        return res.status(400).json({ error: 'Deskripsi maksimal 500 karakter.' });
      }
      if (!['Internal Tim Hukum', 'Khusus Kepala Pengacara'].includes(accessLevel)) {
        return res.status(400).json({ error: 'Tingkat akses dokumen tidak valid.' });
      }
      if (accessLevel === 'Khusus Kepala Pengacara' && req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
        return res.status(403).json({ error: 'Tingkat akses khusus hanya dapat dipilih Kepala Pengacara.' });
      }

      const storedFileName = `${crypto.randomUUID()}${extension}`;
      await fs.promises.mkdir(DOCUMENT_UPLOAD_DIR, { recursive: true });
      storedPath = path.join(DOCUMENT_UPLOAD_DIR, storedFileName);
      await fs.promises.writeFile(storedPath, file, { flag: 'wx' });

      const draft = await store.addDraft(req.sessionInfo, roomId, {
        title,
        docType,
        caseId,
        content: description || 'Dokumen diunggah sebagai lampiran.',
        submitForReview: false,
        documentDetails: {
          documentNumber: String(metadata.documentNumber || '').trim().slice(0, 120),
          documentDate,
          accessLevel,
          description,
          originalFileName,
          storedFileName,
          fileSize: file.length,
        },
      });

      res.status(201).json({ draft });
    } catch (error) {
      if (storedPath) {
        try {
          await fs.promises.unlink(storedPath);
        } catch (cleanupError) {
          if (cleanupError.code !== 'ENOENT') {
            console.error('[Document upload cleanup failed]', cleanupError);
          }
        }
      }
      next(error);
    }
  }
);

app.get('/api/drafts/:draftId/file', requireAuth, async (req, res, next) => {
  try {
    const attachment = await store.getDraftAttachment(req.params.draftId);
    if (!attachment) return res.status(404).json({ error: 'Lampiran dokumen tidak ditemukan.' });
    if (!(await store.hasRoomAccess(req.sessionInfo, attachment.room_id))) {
      return res.status(403).json({ error: 'Anda tidak memiliki akses ke lampiran ini.' });
    }
    if (attachment.access_level === 'Khusus Kepala Pengacara' &&
        req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Dokumen ini hanya dapat diakses Kepala Pengacara.' });
    }

    const filePath = path.join(DOCUMENT_UPLOAD_DIR, attachment.stored_file_name);
    try {
      await fs.promises.access(filePath, fs.constants.R_OK);
    } catch {
      return res.status(404).json({ error: 'File lampiran tidak tersedia di penyimpanan.' });
    }

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.download(filePath, attachment.original_file_name, (error) => {
      if (error) next(error);
    });
  } catch (error) {
    next(error);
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

app.post('/api/rooms/:roomId/logs', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }
    const payload = req.body || {};
    const activity = typeof payload.activity === 'string' ? payload.activity.trim() : '';
    const caseNumber = typeof payload.caseNumber === 'string'
      ? payload.caseNumber.trim()
      : 'Umum';
    const hours = payload.hours == null ? 1 : Number(payload.hours);
    const workDate = payload.date == null
      ? ''
      : typeof payload.date === 'string'
        ? payload.date.trim()
        : 'invalid';
    const parsedDate = new Date(`${workDate}T00:00:00Z`);
    const validDate = !workDate || (
      /^\d{4}-\d{2}-\d{2}$/.test(workDate) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === workDate
    );

    if (!activity || activity.length > 2000 || caseNumber.length > 120) {
      return res.status(400).json({ error: 'Uraian wajib diisi dan nomor perkara maksimal 120 karakter.' });
    }
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 24) {
      return res.status(400).json({ error: 'Jam kerja harus antara 0,5 dan 24 jam.' });
    }
    if (typeof payload.billable !== 'undefined' && typeof payload.billable !== 'boolean') {
      return res.status(400).json({ error: 'Jenis jam kerja tidak valid.' });
    }
    if (!validDate) {
      return res.status(400).json({ error: 'Tanggal log kerja tidak valid.' });
    }
    const created = await store.addWorkLog(req.sessionInfo, roomId, {
      ...payload,
      activity,
      caseNumber,
      hours,
      date: workDate || undefined,
    });
    res.status(201).json({ log: created });
  } catch (err) {
    next(err);
  }
});

app.post('/api/rooms/:roomId/hearings', requireAuth, async (req, res, next) => {
  try {
    const { roomId } = req.params;
    if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
      return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
    }

    const payload = req.body || {};
    const caseId = String(payload.caseId || '').trim();
    const court = String(payload.court || '').trim();
    const agenda = String(payload.agenda || '').trim();
    const hearingDate = String(payload.hearingDate || '').trim();
    const startTime = String(payload.startTime || '').trim();
    const endTime = String(payload.endTime || '').trim();
    const attendees = payload.attendees;
    const notes = String(payload.notes || '').trim();
    const parsedDate = new Date(`${hearingDate}T00:00:00Z`);
    const validDate = /^\d{4}-\d{2}-\d{2}$/.test(hearingDate) &&
      !Number.isNaN(parsedDate.getTime()) &&
      parsedDate.toISOString().slice(0, 10) === hearingDate;

    if (!caseId || !court || court.length > 150 || !agenda || agenda.length > 160) {
      return res.status(400).json({ error: 'Perkara, pengadilan, dan agenda sidang wajib diisi.' });
    }
    if (!validDate || !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime) || endTime <= startTime) {
      return res.status(400).json({ error: 'Tanggal dan rentang waktu sidang tidak valid.' });
    }
    if (!Array.isArray(attendees) ||
        attendees.some((attendee) => !['Klien', 'Pihak Lawan', 'Saksi', 'Lainnya'].includes(attendee)) ||
        new Set(attendees).size !== attendees.length) {
      return res.status(400).json({ error: 'Daftar pihak yang hadir tidak valid.' });
    }
    if (notes.length > 500 || String(payload.caseNumber || '').length > 120 ||
        String(payload.courtroom || '').length > 120 || String(payload.judge || '').length > 180) {
      return res.status(400).json({ error: 'Informasi sidang melebihi batas karakter.' });
    }

    const hearing = await store.addCourtHearing(req.sessionInfo, roomId, {
      ...payload,
      caseId,
      court,
      agenda,
      hearingDate,
      startTime,
      endTime,
      attendees,
      notes,
    });
    if (!hearing) return res.status(400).json({ error: 'Perkara tidak ditemukan di ruang kerja ini.' });
    res.status(201).json({ hearing });
  } catch (error) {
    next(error);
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

app.get('/api/head/performance-report', requireAuth, async (req, res, next) => {
  try {
    if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengakses laporan agregat tim.' });
    }
    const { start, end } = req.query;
    const report = await store.getTeamPerformanceReport(String(start || ''), String(end || ''));
    res.json({ report });
  } catch (err) {
    if (err?.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

app.get('/api/notifications', requireAuth, async (req, res, next) => {
  try {
    const notifications = await store.listNotifications(req.sessionInfo.user.id);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/notifications/read-all', requireAuth, async (req, res, next) => {
  try {
    const updated = await store.markAllNotificationsRead(req.sessionInfo.user.id);
    res.json({ updated });
  } catch (err) {
    next(err);
  }
});

app.patch('/api/notifications/:notificationId/read', requireAuth, async (req, res, next) => {
  try {
    const updated = await store.markNotificationRead(
      req.sessionInfo.user.id,
      req.params.notificationId
    );
    if (!updated) return res.status(404).json({ error: 'Notifikasi tidak ditemukan.' });
    res.json({ ok: true });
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
