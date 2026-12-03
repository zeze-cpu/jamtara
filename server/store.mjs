import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'runtime-store.json');

function hashSecret(secret) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(secret, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifySecret(secret, storedHash) {
  if (!secret || !storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derivedBuf = crypto.scryptSync(secret, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

function createSeedState() {
  return {
    users: [
      {
        id: 'usr-kepala',
        username: 'hendra.wijaya',
        name: 'Dr. Hendra Wijaya, S.H., LL.M.',
        role: 'KEPALA_PENGACARA',
        title: 'Kepala Pengacara (Managing Partner)',
        nia: 'NIA-01.0042.PERADI',
        division: 'Direksi & Supervisi Firma',
        passwordHash: hashSecret('jamtara-kepala'),
        avatarColor: '#b48a3e',
      },
      {
        id: 'usr-budi',
        username: 'budi.santoso',
        name: 'Budi Santoso, S.H., M.H.',
        role: 'PENGACARA',
        title: 'Advokat Senior — Pidana & Litigasi',
        nia: 'NIA-14.0819.PERADI',
        division: 'Divisi Pidana & Litigasi',
        roomId: 'room-101',
        passwordHash: hashSecret('pengacara123'),
        avatarColor: '#1e3a5f',
      },
      {
        id: 'usr-sari',
        username: 'sari.kusuma',
        name: 'Sari Kusuma, S.H., M.Kn.',
        role: 'PENGACARA',
        title: 'Advokat — Hukum Bisnis & Korporasi',
        nia: 'NIA-17.1105.PERADI',
        division: 'Divisi Korporasi & Kontrak',
        roomId: 'room-102',
        passwordHash: hashSecret('pengacara123'),
        avatarColor: '#2c5282',
      },
      {
        id: 'usr-dimas',
        username: 'dimas.pratama',
        name: 'Dimas Pratama, S.H.',
        role: 'PENGACARA',
        title: 'Advokat — Perdata, Agraria & HAKI',
        nia: 'NIA-20.0341.PERADI',
        division: 'Divisi Perdata & HAKI',
        roomId: 'room-103',
        passwordHash: hashSecret('pengacara123'),
        avatarColor: '#285e61',
      },
    ],
    rooms: [
      {
        id: 'room-101',
        roomNumber: 'R-101',
        name: 'Ruang Kerja 101 — Pidana & Litigasi',
        division: 'Divisi Pidana & Litigasi',
        ownerId: 'usr-budi',
        description: 'Penanganan perkara pidana umum/khusus, praperadilan, serta pembelaan di pengadilan negeri.',
        roomPasswordHash: hashSecret('pidana101'),
        defaultHint: 'pidana101',
      },
      {
        id: 'room-102',
        roomNumber: 'R-102',
        name: 'Ruang Kerja 102 — Korporasi & Kontrak',
        division: 'Divisi Korporasi & Kontrak',
        ownerId: 'usr-sari',
        description: 'Penyusunan kontrak komersial, uji tuntas hukum (legal due diligence), dan sengketa niaga.',
        roomPasswordHash: hashSecret('korporasi102'),
        defaultHint: 'korporasi102',
      },
      {
        id: 'room-103',
        roomNumber: 'R-103',
        name: 'Ruang Kerja 103 — Perdata & HAKI',
        division: 'Divisi Perdata & HAKI',
        ownerId: 'usr-dimas',
        description: 'Gugatan wanprestasi, perbuatan melawan hukum, sengketa pertanahan, dan hak kekayaan intelektual.',
        roomPasswordHash: hashSecret('perdata103'),
        defaultHint: 'perdata103',
      },
    ],
    cases: [
      {
        id: 'case-001',
        roomId: 'room-101',
        caseNumber: '142/Pid.B/2026/PN.Jkt.Sel',
        clientName: 'PT Nusantara Logistik Mandiri',
        opposingParty: 'Jaksa Penuntut Umum / Pelapor Ex-Vendor',
        category: 'Pidana Ekonomi',
        court: 'PN Jakarta Selatan',
        status: 'Sidang Pembuktian',
        nextHearingDate: '2026-12-10',
        disputeValue: 'Rp 2.400.000.000',
        summary: 'Pendampingan korporasi terkait dugaan penggelapan dalam jabatan oleh oknum manajer gudang.',
        createdAt: '2026-11-18T09:15:00+07:00',
        updatedBy: 'Budi Santoso, S.H., M.H.',
      },
      {
        id: 'case-002',
        roomId: 'room-102',
        caseNumber: '028/LDD-CORP/JMT/2026',
        clientName: 'PT Artha Energi Sejahtera',
        opposingParty: 'Consortium Solarindo Pte. Ltd.',
        category: 'Hukum Korporasi & Kontrak',
        court: 'BANI / Negosiasi Non-Litigasi',
        status: 'Finalisasi Kontrak',
        nextHearingDate: '2026-12-08',
        disputeValue: 'Rp 18.500.000.000',
        summary: 'Penyusunan perjanjian joint venture dan klausul arbitrase proyek pembangkit surya.',
        createdAt: '2026-11-22T14:20:00+07:00',
        updatedBy: 'Sari Kusuma, S.H., M.Kn.',
      },
      {
        id: 'case-003',
        roomId: 'room-103',
        caseNumber: '519/Pdt.G/2026/PN.Bdg',
        clientName: 'Bapak Gunawan Hartono',
        opposingParty: 'CV Karya Maju Properti',
        category: 'Perdata Wanprestasi',
        court: 'PN Bandung',
        status: 'Mediasi',
        nextHearingDate: '2026-12-12',
        disputeValue: 'Rp 4.150.000.000',
        summary: 'Gugatan wanprestasi penyerahan sertifikat hak milik kavling komersial yang tertunda 18 bulan.',
        createdAt: '2026-11-25T11:00:00+07:00',
        updatedBy: 'Dimas Pratama, S.H.',
      },
    ],
    drafts: [
      {
        id: 'draft-001',
        roomId: 'room-101',
        caseId: 'case-001',
        title: 'Nota Keberatan (Eksepsi) Terdakwa I',
        docType: 'Eksepsi / Pembelaan',
        legalBasis: 'Pasal 156 ayat (1) KUHAP, Pasal 374 KUHP',
        content:
          'Bahwa surat dakwaan Jaksa Penuntut Umum tidak cermat menguraikan tempus dan locus delicti terkait audit inventaris gudang periode Kuartal II 2026. Mohon Majelis Hakim menyatakan dakwaan batal demi hukum.',
        evidenceList: '1. Berita Acara Audit Internal\n2. Log Akses Gudang Digital\n3. Surat Kuasa Khusus',
        reviewStatus: 'Menunggu Review',
        headLawyerNote: '',
        authorName: 'Budi Santoso, S.H., M.H.',
        updatedAt: '2026-12-02T16:40:00+07:00',
      },
      {
        id: 'draft-002',
        roomId: 'room-102',
        caseId: 'case-002',
        title: 'Legal Opinion Klausul Force Majeure & Arbitrase',
        docType: 'Legal Opinion',
        legalBasis: 'Pasal 1338 KUHPerdata, UU No. 30 Tahun 1999 tentang Arbitrase',
        content:
          'Menyarankan penggunaan klausul eskalasi sengketa 30 hari musyawarah direksi sebelum masuk ke BANI Jakarta dengan hukum yang berlaku adalah Hukum Negara Republik Indonesia.',
        evidenceList: '1. Draf Joint Venture Agreement v3\n2. Akta Pendirian PT Artha Energi',
        reviewStatus: 'Disetujui',
        headLawyerNote: 'Analisis sudah komprehensif. Pastikan batas tanggung jawab ganti rugi dicantumkan maksimal 15% nilai kontrak.',
        authorName: 'Sari Kusuma, S.H., M.Kn.',
        updatedAt: '2026-12-01T10:15:00+07:00',
      },
      {
        id: 'draft-003',
        roomId: 'room-103',
        caseId: 'case-003',
        title: 'Surat Somasi II & Peringatan Wanprestasi',
        docType: 'Somasi',
        legalBasis: 'Pasal 1238 & Pasal 1243 KUHPerdata',
        content:
          'Memberikan tenggang waktu 7 (tujuh) hari kerja kepada pihak CV Karya Maju Properti untuk menyerahkan SHM induk atau mengembalikan seluruh dana pembayaran disertai ganti rugi bunga moratoir.',
        evidenceList: '1. PPJB Nomor 09/2025\n2. Bukti Transfer Termin I-IV',
        reviewStatus: 'Menunggu Review',
        headLawyerNote: '',
        authorName: 'Dimas Pratama, S.H.',
        updatedAt: '2026-12-02T13:05:00+07:00',
      },
    ],
    workLogs: [
      {
        id: 'log-001',
        roomId: 'room-101',
        caseNumber: '142/Pid.B/2026/PN.Jkt.Sel',
        activity: 'Pemeriksaan berkas BAP saksi pelapor dan penyusunan matriks alibi.',
        hours: 3.5,
        billable: true,
        authorName: 'Budi Santoso, S.H., M.H.',
        date: '2026-12-02',
      },
      {
        id: 'log-002',
        roomId: 'room-102',
        caseNumber: '028/LDD-CORP/JMT/2026',
        activity: 'Rapat negosiasi klausul ganti rugi bersama tim legal Consortium Solarindo.',
        hours: 2.0,
        billable: true,
        authorName: 'Sari Kusuma, S.H., M.Kn.',
        date: '2026-12-02',
      },
    ],
    meetingRooms: [
      {
        id: 'JMT-RAPAT-PARTNER',
        title: 'Rapat Internal Partner & Pengacara Jamtara',
        hostName: 'Dr. Hendra Wijaya, S.H., LL.M.',
        category: 'Rapat Internal Firma',
        isConfidential: true,
        createdAt: '2026-12-03T08:00:00+07:00',
      },
      {
        id: 'JMT-SIDANG-01',
        title: 'Koordinasi Persiapan Sidang & Klien VIP',
        hostName: 'Budi Santoso, S.H., M.H.',
        category: 'Konsultasi Klien',
        isConfidential: true,
        createdAt: '2026-12-03T09:30:00+07:00',
      },
      {
        id: 'JMT-MEDIASI-02',
        title: 'Ruang Mediasi & Negosiasi Kontrak Korporasi',
        hostName: 'Sari Kusuma, S.H., M.Kn.',
        category: 'Mediasi & Negosiasi',
        isConfidential: false,
        createdAt: '2026-12-03T10:15:00+07:00',
      },
    ],
  };
}

export class JamtaraStore {
  constructor() {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(STORE_PATH)) {
      try {
        const raw = fs.readFileSync(STORE_PATH, 'utf8');
        this.state = JSON.parse(raw);
      } catch {
        this.state = createSeedState();
        this.save();
      }
    } else {
      this.state = createSeedState();
      this.save();
    }
    // In-memory active login sessions: token -> { userId, unlockedRooms: Set<string>, createdAt }
    this.sessions = new Map();
  }

  save() {
    fs.writeFileSync(STORE_PATH, JSON.stringify(this.state, null, 2), 'utf8');
  }

  sanitizeUser(user) {
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      title: user.title,
      nia: user.nia,
      division: user.division,
      roomId: user.roomId || null,
      avatarColor: user.avatarColor,
    };
  }

  authenticate(username, password) {
    const normalized = String(username || '').trim().toLowerCase();
    const user = this.state.users.find((u) => u.username.toLowerCase() === normalized);
    if (!user || !verifySecret(String(password || ''), user.passwordHash)) {
      return null;
    }
    const token = crypto.randomBytes(24).toString('hex');
    this.sessions.set(token, {
      userId: user.id,
      unlockedRooms: new Set(),
      createdAt: Date.now(),
    });
    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  getSession(token) {
    if (!token) return null;
    const session = this.sessions.get(token);
    if (!session) return null;
    const user = this.state.users.find((u) => u.id === session.userId);
    if (!user) return null;
    return { session, user };
  }

  logout(token) {
    this.sessions.delete(token);
  }

  listRoomsForUser(sessionInfo) {
    const { session, user } = sessionInfo;
    const isHead = user.role === 'KEPALA_PENGACARA';
    return this.state.rooms.map((room) => {
      const owner = this.state.users.find((u) => u.id === room.ownerId);
      const roomCases = this.state.cases.filter((c) => c.roomId === room.id);
      const roomDrafts = this.state.drafts.filter((d) => d.roomId === room.id);
      const pendingReviewCount = roomDrafts.filter((d) => d.reviewStatus === 'Menunggu Review').length;
      const isUnlocked = isHead || session.unlockedRooms.has(room.id);
      return {
        id: room.id,
        roomNumber: room.roomNumber,
        name: room.name,
        division: room.division,
        description: room.description,
        ownerId: room.ownerId,
        ownerName: owner ? owner.name : 'Advokat Jamtara',
        ownerTitle: owner ? owner.title : '',
        ownerNia: owner ? owner.nia : '',
        ownerAvatarColor: owner ? owner.avatarColor : '#1e3a5f',
        caseCount: roomCases.length,
        draftCount: roomDrafts.length,
        pendingReviewCount,
        isUnlocked,
        requiresPassword: !isHead,
        canBypassWithoutPassword: isHead,
      };
    });
  }

  enterRoom(sessionInfo, roomId, password) {
    const { session, user } = sessionInfo;
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (!room) {
      return { ok: false, status: 404, error: 'Ruang kerja tidak ditemukan.' };
    }

    // Kepala Pengacara enters any lawyer room without needing a password
    if (user.role === 'KEPALA_PENGACARA') {
      session.unlockedRooms.add(room.id);
      return {
        ok: true,
        accessMode: 'BYPASS_KEPALA_PENGACARA',
        message: `Akses Supervisi Kepala Pengacara diberikan tanpa sandi untuk ${room.name}.`,
      };
    }

    // Regular lawyer must provide the room's workspace password
    if (!password || !verifySecret(String(password), room.roomPasswordHash)) {
      return {
        ok: false,
        status: 403,
        error: 'Sandi ruang kerja salah. Pengacara wajib memasukkan sandi ruangan yang benar.',
      };
    }

    session.unlockedRooms.add(room.id);
    return {
      ok: true,
      accessMode: 'PASSWORD_VERIFIED',
      message: `Sandi terverifikasi. Selamat bekerja di ${room.name}.`,
    };
  }

  hasRoomAccess(sessionInfo, roomId) {
    const { session, user } = sessionInfo;
    if (user.role === 'KEPALA_PENGACARA') return true;
    return session.unlockedRooms.has(roomId);
  }

  getRoomWorkspace(sessionInfo, roomId) {
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (!room) return null;
    const owner = this.state.users.find((u) => u.id === room.ownerId);
    const isHead = sessionInfo.user.role === 'KEPALA_PENGACARA';
    return {
      room: {
        id: room.id,
        roomNumber: room.roomNumber,
        name: room.name,
        division: room.division,
        description: room.description,
        ownerId: room.ownerId,
        ownerName: owner ? owner.name : 'Advokat Jamtara',
        ownerTitle: owner ? owner.title : '',
        ownerNia: owner ? owner.nia : '',
      },
      accessMode: isHead ? 'BYPASS_KEPALA_PENGACARA' : 'PASSWORD_VERIFIED',
      cases: this.state.cases.filter((c) => c.roomId === roomId),
      drafts: this.state.drafts.filter((d) => d.roomId === roomId),
      workLogs: this.state.workLogs.filter((l) => l.roomId === roomId),
    };
  }

  changeRoomPassword(sessionInfo, roomId, newPassword) {
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (!room) return { ok: false, status: 404, error: 'Ruangan tidak ditemukan.' };
    const isHead = sessionInfo.user.role === 'KEPALA_PENGACARA';
    const isOwnerWithAccess =
      sessionInfo.user.id === room.ownerId && sessionInfo.session.unlockedRooms.has(roomId);
    if (!isHead && !isOwnerWithAccess) {
      return {
        ok: false,
        status: 403,
        error: 'Hanya pemilik ruangan yang sudah masuk atau Kepala Pengacara yang dapat mengubah sandi.',
      };
    }
    if (!newPassword || String(newPassword).trim().length < 4) {
      return { ok: false, status: 400, error: 'Sandi baru minimal 4 karakter.' };
    }
    room.roomPasswordHash = hashSecret(String(newPassword).trim());
    this.save();
    return { ok: true };
  }

  addCase(sessionInfo, roomId, payload) {
    const newCase = {
      id: `case-${crypto.randomUUID().slice(0, 8)}`,
      roomId,
      caseNumber: String(payload.caseNumber || '').trim() || `REG-${Date.now().toString().slice(-5)}/JMT/2026`,
      clientName: String(payload.clientName || '').trim(),
      opposingParty: String(payload.opposingParty || '').trim() || '-',
      category: String(payload.category || 'Perdata').trim(),
      court: String(payload.court || 'PN Jakarta Pusat').trim(),
      status: String(payload.status || 'Konsultasi Awal').trim(),
      nextHearingDate: String(payload.nextHearingDate || '').trim(),
      disputeValue: String(payload.disputeValue || '-').trim(),
      summary: String(payload.summary || '').trim(),
      createdAt: new Date().toISOString(),
      updatedBy: sessionInfo.user.name,
    };
    this.state.cases.unshift(newCase);
    this.save();
    return newCase;
  }

  updateCaseStatus(caseId, status) {
    const found = this.state.cases.find((c) => c.id === caseId);
    if (!found) return null;
    found.status = status;
    this.save();
    return found;
  }

  addDraft(sessionInfo, roomId, payload) {
    const newDraft = {
      id: `draft-${crypto.randomUUID().slice(0, 8)}`,
      roomId,
      caseId: payload.caseId || null,
      title: String(payload.title || '').trim(),
      docType: String(payload.docType || 'Legal Opinion').trim(),
      legalBasis: String(payload.legalBasis || '').trim(),
      content: String(payload.content || '').trim(),
      evidenceList: String(payload.evidenceList || '').trim(),
      reviewStatus: payload.submitForReview ? 'Menunggu Review' : 'Draft',
      headLawyerNote: '',
      authorName: sessionInfo.user.name,
      updatedAt: new Date().toISOString(),
    };
    this.state.drafts.unshift(newDraft);
    this.save();
    return newDraft;
  }

  reviewDraft(draftId, reviewStatus, headLawyerNote) {
    const draft = this.state.drafts.find((d) => d.id === draftId);
    if (!draft) return null;
    draft.reviewStatus = reviewStatus;
    draft.headLawyerNote = String(headLawyerNote || '').trim();
    draft.updatedAt = new Date().toISOString();
    this.save();
    return draft;
  }

  addWorkLog(sessionInfo, roomId, payload) {
    const newLog = {
      id: `log-${crypto.randomUUID().slice(0, 8)}`,
      roomId,
      caseNumber: String(payload.caseNumber || 'Umum').trim(),
      activity: String(payload.activity || '').trim(),
      hours: Number(payload.hours) || 1,
      billable: Boolean(payload.billable ?? true),
      authorName: sessionInfo.user.name,
      date: String(payload.date || new Date().toISOString().slice(0, 10)),
    };
    this.state.workLogs.unshift(newLog);
    this.save();
    return newLog;
  }

  getHeadOverview() {
    const rooms = this.state.rooms.map((room) => {
      const owner = this.state.users.find((u) => u.id === room.ownerId);
      const cases = this.state.cases.filter((c) => c.roomId === room.id);
      const drafts = this.state.drafts.filter((d) => d.roomId === room.id);
      const logs = this.state.workLogs.filter((l) => l.roomId === room.id);
      return {
        id: room.id,
        roomNumber: room.roomNumber,
        name: room.name,
        division: room.division,
        ownerName: owner?.name || '',
        ownerTitle: owner?.title || '',
        caseCount: cases.length,
        draftCount: drafts.length,
        pendingReviewCount: drafts.filter((d) => d.reviewStatus === 'Menunggu Review').length,
        totalBillableHours: logs.filter((l) => l.billable).reduce((acc, item) => acc + item.hours, 0),
      };
    });

    const pendingDrafts = this.state.drafts
      .filter((d) => d.reviewStatus === 'Menunggu Review' || d.reviewStatus === 'Revisi')
      .map((d) => {
        const room = this.state.rooms.find((r) => r.id === d.roomId);
        return {
          ...d,
          roomName: room?.name || d.roomId,
          roomNumber: room?.roomNumber || '',
        };
      });

    return {
      totalCases: this.state.cases.length,
      totalDrafts: this.state.drafts.length,
      pendingReviewCount: this.state.drafts.filter((d) => d.reviewStatus === 'Menunggu Review').length,
      rooms,
      pendingDrafts,
    };
  }

  listMeetingRooms() {
    return this.state.meetingRooms;
  }

  createMeetingRoom(sessionInfo, payload) {
    const rawCode = String(payload.id || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    const id = rawCode || `JMT-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${Date.now().toString().slice(-3)}`;
    const existing = this.state.meetingRooms.find((m) => m.id === id);
    if (existing) return existing;
    const room = {
      id,
      title: String(payload.title || 'Rapat Hukum Jamtara').trim(),
      hostName: sessionInfo.user.name,
      category: String(payload.category || 'Koordinasi Perkara').trim(),
      isConfidential: Boolean(payload.isConfidential ?? true),
      createdAt: new Date().toISOString(),
    };
    this.state.meetingRooms.unshift(room);
    this.save();
    return room;
  }
}
