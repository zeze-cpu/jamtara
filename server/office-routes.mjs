import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';

export function createOfficeRouter({ store, requireAuth, documentUploadDir }) {
  const router = express.Router();

  router.post('/auth/change-password', requireAuth, async (req, res, next) => {
    try {
      if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
        return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengubah sandi akun.' });
      }
      const { currentPassword, newPassword } = req.body || {};
      const result = await store.changeAccountPassword(
        req.sessionInfo,
        currentPassword,
        newPassword
      );
      if (!result.ok) {
        return res.status(result.status).json({ error: result.error });
      }
      res.json({ ok: true, message: 'Sandi akun berhasil diperbarui.' });
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:roomId/enter', requireAuth, async (req, res, next) => {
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

  router.get('/head/archive', requireAuth, async (req, res, next) => {
    try {
      if (req.sessionInfo.user.role !== 'KEPALA_PENGACARA') {
        return res.status(403).json({ error: 'Hanya Kepala Pengacara yang dapat mengakses arsip dokumen.' });
      }
      const archive = await store.getArchive();
      res.json({ archive });
    } catch (err) {
      next(err);
    }
  });

  router.post('/drafts/:draftId/archive', requireAuth, async (req, res, next) => {
    try {
      const result = await store.archiveDraft(req.sessionInfo, req.params.draftId);
      if (!result.ok) return res.status(result.status).json({ error: result.error });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/drafts/:draftId/restore', requireAuth, async (req, res, next) => {
    try {
      const result = await store.restoreDraft(req.sessionInfo, req.params.draftId);
      if (!result.ok) return res.status(result.status).json({ error: result.error });
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  router.post('/rooms/:roomId/drafts', requireAuth, async (req, res, next) => {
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

  router.post(
    '/rooms/:roomId/documents',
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
        await fs.promises.mkdir(documentUploadDir, { recursive: true });
        storedPath = path.join(documentUploadDir, storedFileName);
        await fs.promises.writeFile(storedPath, file, { flag: 'wx' });

        const draft = await store.addDraft(req.sessionInfo, roomId, {
          title,
          docType,
          caseId,
          content: description || 'Dokumen diunggah sebagai lampiran.',
          submitForReview: true,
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

  router.get('/drafts/:draftId/file', requireAuth, async (req, res, next) => {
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

      const filePath = path.join(documentUploadDir, attachment.stored_file_name);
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

  router.post('/rooms/:roomId/logs', requireAuth, async (req, res, next) => {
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

  router.post('/rooms/:roomId/hearings', requireAuth, async (req, res, next) => {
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

  router.put('/rooms/:roomId/hearings/:hearingId', requireAuth, async (req, res, next) => {
    try {
      const { roomId, hearingId } = req.params;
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

      const hearing = await store.updateCourtHearing(req.sessionInfo, roomId, hearingId, {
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
      if (!hearing) return res.status(404).json({ error: 'Jadwal sidang atau perkara terkait tidak ditemukan.' });
      res.json({ hearing });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/rooms/:roomId/hearings/:hearingId', requireAuth, async (req, res, next) => {
    try {
      const { roomId, hearingId } = req.params;
      if (!(await store.hasRoomAccess(req.sessionInfo, roomId))) {
        return res.status(403).json({ error: 'Akses ruang kerja belum dibuka.' });
      }
      const deleted = await store.deleteCourtHearing(roomId, hearingId);
      if (!deleted) return res.status(404).json({ error: 'Jadwal sidang tidak ditemukan.' });
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  router.get('/head/performance-report', requireAuth, async (req, res, next) => {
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

  router.get('/notifications', requireAuth, async (req, res, next) => {
    try {
      const notifications = await store.listNotifications(req.sessionInfo.user.id);
      res.json({ notifications });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/notifications/read-all', requireAuth, async (req, res, next) => {
    try {
      const updated = await store.markAllNotificationsRead(req.sessionInfo.user.id);
      res.json({ updated });
    } catch (err) {
      next(err);
    }
  });

  router.patch('/notifications/:notificationId/read', requireAuth, async (req, res, next) => {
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

  return router;
}
