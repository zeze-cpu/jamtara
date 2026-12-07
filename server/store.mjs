import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA_PATH = path.join(__dirname, '..', 'database', 'jamtara_office.sql');
export const DOCUMENT_UPLOAD_DIR =
  process.env.DOCUMENT_UPLOAD_DIR || path.join(__dirname, 'document-uploads');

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

export class JamtaraStore {
  constructor() {
    this.dbConfig = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME || 'jamtara_office',
    };
    this.pool = null;
  }

  async init() {
    // Ensure database & tables exist using schema SQL
    const bootstrapConn = await mysql.createConnection({
      host: this.dbConfig.host,
      port: this.dbConfig.port,
      user: this.dbConfig.user,
      password: this.dbConfig.password,
      multipleStatements: true,
    });
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await bootstrapConn.query(schemaSql);
    await bootstrapConn.end();

    this.pool = mysql.createPool({
      ...this.dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 10000,
      dateStrings: true,
    });

    await this.seedIfEmpty();
  }

  async seedIfEmpty() {
    const [rows] = await this.pool.query('SELECT COUNT(*) AS total FROM users');
    if (rows[0].total > 0) return;

    const users = [
      [
        'usr-kepala',
        'hendra.wijaya',
        'Dr. Hendra Wijaya, S.H., LL.M.',
        'KEPALA_PENGACARA',
        'Kepala Pengacara',
        'NIA-01.0042.PERADI',
        'Direksi & Supervisi Firma',
        null,
        hashSecret('jamtara-kepala'),
        '#b48a3e',
      ],
      [
        'usr-budi',
        'budi.santoso',
        'Budi Santoso, S.H., M.H.',
        'PENGACARA',
        'Advokat Senior — Pidana & Litigasi',
        'NIA-14.0819.PERADI',
        'Divisi Pidana & Litigasi',
        'room-101',
        hashSecret('pengacara123'),
        '#1e3a5f',
      ],
      [
        'usr-sari',
        'sari.kusuma',
        'Sari Kusuma, S.H., M.Kn.',
        'PENGACARA',
        'Advokat — Hukum Bisnis & Korporasi',
        'NIA-17.1105.PERADI',
        'Divisi Korporasi & Kontrak',
        'room-102',
        hashSecret('pengacara123'),
        '#2c5282',
      ],
      [
        'usr-dimas',
        'dimas.pratama',
        'Dimas Pratama, S.H.',
        'PENGACARA',
        'Advokat — Perdata, Agraria & HAKI',
        'NIA-20.0341.PERADI',
        'Divisi Perdata & HAKI',
        'room-103',
        hashSecret('pengacara123'),
        '#285e61',
      ],
    ];

    await this.pool.query(
      `INSERT INTO users (id, username, name, role, title, nia, division, room_id, password_hash, avatar_color)
       VALUES ?`,
      [users]
    );

    const rooms = [
      [
        'room-101',
        'R-101',
        'Ruang Kerja 101 — Pidana & Litigasi',
        'Divisi Pidana & Litigasi',
        'usr-budi',
        'Penanganan perkara pidana umum/khusus, praperadilan, serta pembelaan di pengadilan negeri.',
        hashSecret('pidana101'),
      ],
      [
        'room-102',
        'R-102',
        'Ruang Kerja 102 — Korporasi & Kontrak',
        'Divisi Korporasi & Kontrak',
        'usr-sari',
        'Penyusunan kontrak komersial, uji tuntas hukum (legal due diligence), dan sengketa niaga.',
        hashSecret('korporasi102'),
      ],
      [
        'room-103',
        'R-103',
        'Ruang Kerja 103 — Perdata & HAKI',
        'Divisi Perdata & HAKI',
        'usr-dimas',
        'Gugatan wanprestasi, perbuatan melawan hukum, sengketa pertanahan, dan hak kekayaan intelektual.',
        hashSecret('perdata103'),
      ],
    ];

    await this.pool.query(
      `INSERT INTO lawyer_rooms (id, room_number, name, division, owner_id, description, room_password_hash)
       VALUES ?`,
      [rooms]
    );

    const cases = [
      [
        'case-001',
        'room-101',
        '142/Pid.B/2026/PN.Jkt.Sel',
        'PT Nusantara Logistik Mandiri',
        'Jaksa Penuntut Umum / Pelapor Ex-Vendor',
        'Pidana Ekonomi',
        'PN Jakarta Selatan',
        'Sidang Pembuktian',
        '2026-12-10',
        'Rp 2.400.000.000',
        'Pendampingan korporasi terkait dugaan penggelapan dalam jabatan oleh oknum manajer gudang.',
        'Budi Santoso, S.H., M.H.',
      ],
      [
        'case-002',
        'room-102',
        '028/LDD-CORP/JMT/2026',
        'PT Artha Energi Sejahtera',
        'Consortium Solarindo Pte. Ltd.',
        'Hukum Korporasi & Kontrak',
        'BANI / Negosiasi Non-Litigasi',
        'Finalisasi Kontrak',
        '2026-12-08',
        'Rp 18.500.000.000',
        'Penyusunan perjanjian joint venture dan klausul arbitrase proyek pembangkit surya.',
        'Sari Kusuma, S.H., M.Kn.',
      ],
      [
        'case-003',
        'room-103',
        '519/Pdt.G/2026/PN.Bdg',
        'Bapak Gunawan Hartono',
        'CV Karya Maju Properti',
        'Perdata Wanprestasi',
        'PN Bandung',
        'Mediasi',
        '2026-12-12',
        'Rp 4.150.000.000',
        'Gugatan wanprestasi penyerahan sertifikat hak milik kavling komersial yang tertunda 18 bulan.',
        'Dimas Pratama, S.H.',
      ],
    ];

    await this.pool.query(
      `INSERT INTO legal_cases (id, room_id, case_number, client_name, opposing_party, category, court, status, next_hearing_date, dispute_value, summary, updated_by)
       VALUES ?`,
      [cases]
    );

    const drafts = [
      [
        'draft-001',
        'room-101',
        'case-001',
        'Nota Keberatan (Eksepsi) Terdakwa I',
        'Eksepsi / Pembelaan',
        'Pasal 156 ayat (1) KUHAP, Pasal 374 KUHP',
        'Bahwa surat dakwaan Jaksa Penuntut Umum tidak cermat menguraikan tempus dan locus delicti terkait audit inventaris gudang periode Kuartal II 2026. Mohon Majelis Hakim menyatakan dakwaan batal demi hukum.',
        '1. Berita Acara Audit Internal\n2. Log Akses Gudang Digital\n3. Surat Kuasa Khusus',
        'Menunggu Review',
        '',
        'Budi Santoso, S.H., M.H.',
      ],
      [
        'draft-002',
        'room-102',
        'case-002',
        'Legal Opinion Klausul Force Majeure & Arbitrase',
        'Legal Opinion',
        'Pasal 1338 KUHPerdata, UU No. 30 Tahun 1999 tentang Arbitrase',
        'Menyarankan penggunaan klausul eskalasi sengketa 30 hari musyawarah direksi sebelum masuk ke BANI Jakarta dengan hukum yang berlaku adalah Hukum Negara Republik Indonesia.',
        '1. Draf Joint Venture Agreement v3\n2. Akta Pendirian PT Artha Energi',
        'Disetujui',
        'Analisis sudah komprehensif. Pastikan batas tanggung jawab ganti rugi dicantumkan maksimal 15% nilai kontrak.',
        'Sari Kusuma, S.H., M.Kn.',
      ],
      [
        'draft-003',
        'room-103',
        'case-003',
        'Surat Somasi II & Peringatan Wanprestasi',
        'Somasi',
        'Pasal 1238 & Pasal 1243 KUHPerdata',
        'Memberikan tenggang waktu 7 (tujuh) hari kerja kepada pihak CV Karya Maju Properti untuk menyerahkan SHM induk atau mengembalikan seluruh dana pembayaran disertai ganti rugi bunga moratoir.',
        '1. PPJB Nomor 09/2025\n2. Bukti Transfer Termin I-IV',
        'Menunggu Review',
        '',
        'Dimas Pratama, S.H.',
      ],
    ];

    await this.pool.query(
      `INSERT INTO legal_drafts (id, room_id, case_id, title, doc_type, legal_basis, content, evidence_list, review_status, head_lawyer_note, author_name)
       VALUES ?`,
      [drafts]
    );

    const logs = [
      [
        'log-001',
        'room-101',
        '142/Pid.B/2026/PN.Jkt.Sel',
        'Pemeriksaan berkas BAP saksi pelapor dan penyusunan matriks alibi.',
        3.5,
        1,
        'Budi Santoso, S.H., M.H.',
        '2026-12-02',
      ],
      [
        'log-002',
        'room-102',
        '028/LDD-CORP/JMT/2026',
        'Rapat negosiasi klausul ganti rugi bersama tim legal Consortium Solarindo.',
        2.0,
        1,
        'Sari Kusuma, S.H., M.Kn.',
        '2026-12-02',
      ],
    ];

    await this.pool.query(
      `INSERT INTO work_logs (id, room_id, case_number, activity, hours, billable, author_name, work_date)
       VALUES ?`,
      [logs]
    );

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
      roomId: user.room_id || null,
      avatarColor: user.avatar_color,
    };
  }

  queryWithTimeout(sql, values = []) {
    return this.pool.query({ sql, values, timeout: 10000 });
  }

  async authenticate(username, password) {
    const normalized = String(username || '').trim().toLowerCase();
    const [rows] = await this.queryWithTimeout('SELECT * FROM users WHERE LOWER(username) = ? LIMIT 1', [
      normalized,
    ]);
    const user = rows[0];
    if (!user || !verifySecret(String(password || ''), user.password_hash)) {
      return null;
    }

    const token = crypto.randomBytes(24).toString('hex');
    await this.queryWithTimeout(
      'INSERT INTO user_sessions (token, user_id, unlocked_rooms_json) VALUES (?, ?, ?)',
      [token, user.id, JSON.stringify([])]
    );

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async getSession(token) {
    if (!token) return null;
    const [rows] = await this.queryWithTimeout(
      `SELECT s.token, s.unlocked_rooms_json, u.*
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?
       LIMIT 1`,
      [token]
    );
    const row = rows[0];
    if (!row) return null;

    let unlockedArr = [];
    try {
      unlockedArr = JSON.parse(row.unlocked_rooms_json || '[]');
    } catch {
      unlockedArr = [];
    }

    return {
      session: {
        token: row.token,
        userId: row.id,
        unlockedRooms: new Set(unlockedArr),
      },
      user: row,
    };
  }

  async logout(token) {
    await this.pool.query('DELETE FROM user_sessions WHERE token = ?', [token]);
  }

  async saveUnlockedRooms(session) {
    await this.pool.query('UPDATE user_sessions SET unlocked_rooms_json = ? WHERE token = ?', [
      JSON.stringify(Array.from(session.unlockedRooms)),
      session.token,
    ]);
  }

  async listRoomsForUser(sessionInfo) {
    const { session, user } = sessionInfo;
    const isHead = user.role === 'KEPALA_PENGACARA';

    const roomFilter = isHead ? '' : 'WHERE r.owner_id = ?';
    const roomParams = isHead ? [] : [user.id];
    const [rooms] = await this.queryWithTimeout(
      `SELECT r.*, u.name AS owner_name, u.title AS owner_title, u.nia AS owner_nia, u.avatar_color AS owner_avatar_color,
        (SELECT COUNT(*) FROM legal_cases c WHERE c.room_id = r.id) AS case_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id) AS draft_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.review_status = 'Menunggu Review') AS pending_review_count,
        (SELECT COALESCE(SUM(w.hours), 0) FROM work_logs w WHERE w.room_id = r.id AND w.billable = 1) AS total_billable_hours
       FROM lawyer_rooms r
       JOIN users u ON u.id = r.owner_id
       ${roomFilter}
       ORDER BY r.room_number ASC`,
      roomParams
    );

    return rooms.map((room) => {
      const isUnlocked = isHead || session.unlockedRooms.has(room.id);
      return {
        id: room.id,
        roomNumber: room.room_number,
        name: room.name,
        division: room.division,
        description: room.description,
        ownerId: room.owner_id,
        ownerName: room.owner_name,
        ownerTitle: room.owner_title,
        ownerNia: room.owner_nia,
        ownerAvatarColor: room.owner_avatar_color,
        caseCount: Number(room.case_count),
        draftCount: Number(room.draft_count),
        pendingReviewCount: Number(room.pending_review_count),
        totalBillableHours: Number(room.total_billable_hours),
        isUnlocked,
        requiresPassword: !isHead,
        canBypassWithoutPassword: isHead,
      };
    });
  }

  async enterRoom(sessionInfo, roomId, password) {
    const { session, user } = sessionInfo;
    const [rows] = await this.pool.query('SELECT * FROM lawyer_rooms WHERE id = ? LIMIT 1', [
      roomId,
    ]);
    const room = rows[0];
    if (!room) {
      return { ok: false, status: 404, error: 'Ruang kerja tidak ditemukan.' };
    }

    if (user.role === 'KEPALA_PENGACARA') {
      session.unlockedRooms.add(room.id);
      await this.saveUnlockedRooms(session);
      return {
        ok: true,
        accessMode: 'BYPASS_KEPALA_PENGACARA',
        message: `Akses Supervisi Kepala Pengacara diberikan tanpa sandi untuk ${room.name}.`,
      };
    }

    if (room.owner_id !== user.id) {
      return {
        ok: false,
        status: 403,
        error: 'Akses ditolak. Akun pengacara hanya dapat membuka ruang kerja miliknya sendiri.',
      };
    }

    if (user.room_id === room.id) {
      session.unlockedRooms.add(room.id);
      await this.saveUnlockedRooms(session);
      return {
        ok: true,
        accessMode: 'PASSWORD_VERIFIED',
        message: `Ruang kerja pribadi terbuka. Selamat bekerja di ${room.name}.`,
      };
    }

    if (!password || !verifySecret(String(password), room.room_password_hash)) {
      return {
        ok: false,
        status: 403,
        error: 'Sandi ruang kerja salah. Pengacara wajib memasukkan sandi ruangan yang benar.',
      };
    }

    session.unlockedRooms.add(room.id);
    await this.saveUnlockedRooms(session);
    return {
      ok: true,
      accessMode: 'PASSWORD_VERIFIED',
      message: `Sandi terverifikasi. Selamat bekerja di ${room.name}.`,
    };
  }

  hasRoomAccess(sessionInfo, roomId) {
    const { session, user } = sessionInfo;
    if (user.role === 'KEPALA_PENGACARA') return true;
    return user.room_id === roomId && session.unlockedRooms.has(roomId);
  }

  async getRoomWorkspace(sessionInfo, roomId) {
    const [roomRows] = await this.pool.query(
      `SELECT r.*, u.name AS owner_name, u.title AS owner_title, u.nia AS owner_nia
       FROM lawyer_rooms r
       JOIN users u ON u.id = r.owner_id
       WHERE r.id = ? LIMIT 1`,
      [roomId]
    );
    const room = roomRows[0];
    if (!room) return null;

    const [caseRows] = await this.pool.query(
      'SELECT * FROM legal_cases WHERE room_id = ? ORDER BY created_at DESC',
      [roomId]
    );
    const [draftRows] = await this.pool.query(
      `SELECT d.*, dd.document_number, dd.document_date, dd.access_level,
              dd.description AS document_description, dd.original_file_name,
              dd.stored_file_name, dd.file_size
       FROM legal_drafts d
       LEFT JOIN legal_document_details dd ON dd.draft_id = d.id
       WHERE d.room_id = ?
         AND (dd.access_level IS NULL OR dd.access_level != 'Khusus Kepala Pengacara' OR ? = 'KEPALA_PENGACARA')
       ORDER BY d.updated_at DESC`,
      [roomId, sessionInfo.user.role]
    );
    const [logRows] = await this.pool.query(
      'SELECT * FROM work_logs WHERE room_id = ? ORDER BY work_date DESC, created_at DESC',
      [roomId]
    );
    const [hearingRows] = await this.pool.query(
      `SELECT h.*, COALESCE(NULLIF(h.case_number, ''), c.case_number, '') AS resolved_case_number
       FROM court_hearings h
       LEFT JOIN legal_cases c ON c.id = h.case_id
       WHERE h.room_id = ?
       ORDER BY h.hearing_date ASC, h.start_time ASC`,
      [roomId]
    );

    const isHead = sessionInfo.user.role === 'KEPALA_PENGACARA';
    return {
      room: {
        id: room.id,
        roomNumber: room.room_number,
        name: room.name,
        division: room.division,
        description: room.description,
        ownerId: room.owner_id,
        ownerName: room.owner_name,
        ownerTitle: room.owner_title,
        ownerNia: room.owner_nia,
      },
      accessMode: isHead ? 'BYPASS_KEPALA_PENGACARA' : 'PASSWORD_VERIFIED',
      cases: caseRows.map((c) => ({
        id: c.id,
        roomId: c.room_id,
        caseNumber: c.case_number,
        clientName: c.client_name,
        opposingParty: c.opposing_party,
        category: c.category,
        court: c.court,
        status: c.status,
        nextHearingDate: c.next_hearing_date,
        disputeValue: c.dispute_value,
        summary: c.summary,
        createdAt: c.created_at,
        updatedBy: c.updated_by,
      })),
      drafts: draftRows.map((d) => ({
        id: d.id,
        roomId: d.room_id,
        caseId: d.case_id,
        title: d.title,
        docType: d.doc_type,
        legalBasis: d.legal_basis,
        content: d.content,
        evidenceList: d.evidence_list,
        reviewStatus: d.review_status,
        headLawyerNote: d.head_lawyer_note,
        authorName: d.author_name,
        updatedAt: d.updated_at,
        documentNumber: d.document_number ?? undefined,
        documentDate: d.document_date ?? undefined,
        accessLevel: d.access_level ?? undefined,
        description: d.document_description ?? undefined,
        fileName: d.original_file_name ?? undefined,
        fileSize: d.file_size == null ? undefined : Number(d.file_size),
      })),
      workLogs: logRows.map((l) => ({
        id: l.id,
        roomId: l.room_id,
        caseNumber: l.case_number,
        activity: l.activity,
        hours: Number(l.hours),
        billable: Boolean(l.billable),
        authorName: l.author_name,
        date: l.work_date,
      })),
      hearings: hearingRows.map((h) => ({
        id: h.id,
        roomId: h.room_id,
        caseId: h.case_id,
        caseNumber: h.resolved_case_number,
        court: h.court,
        courtroom: h.courtroom,
        agenda: h.agenda,
        judge: h.judge,
        hearingDate: h.hearing_date,
        startTime: h.start_time,
        endTime: h.end_time,
        attendees: JSON.parse(h.attendees_json),
        notes: h.notes,
        createdBy: h.created_by,
        createdAt: h.created_at,
      })),
    };
  }

  async changeRoomPassword(sessionInfo, roomId, currentPassword, newPassword) {
    const [rows] = await this.pool.query('SELECT * FROM lawyer_rooms WHERE id = ? LIMIT 1', [
      roomId,
    ]);
    const room = rows[0];
    if (!room) return { ok: false, status: 404, error: 'Ruangan tidak ditemukan.' };

    const isHead = sessionInfo.user.role === 'KEPALA_PENGACARA';
    const isOwnerWithAccess =
      sessionInfo.user.id === room.owner_id && sessionInfo.session.unlockedRooms.has(roomId);
    if (!isHead && !isOwnerWithAccess) {
      return {
        ok: false,
        status: 403,
        error: 'Hanya pemilik ruangan yang sudah masuk atau Kepala Pengacara yang dapat mengubah sandi.',
      };
    }
    if (!currentPassword || !verifySecret(String(currentPassword).trim(), room.room_password_hash)) {
      return { ok: false, status: 400, error: 'Sandi saat ini tidak sesuai.' };
    }

    const password = String(newPassword || '').trim();
    const meetsRequirements =
      password.length >= 8 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[\d\W_]/.test(password);
    if (!meetsRequirements) {
      return {
        ok: false,
        status: 400,
        error: 'Sandi baru harus minimal 8 karakter, memiliki huruf besar dan kecil, serta angka atau simbol.',
      };
    }

    await this.pool.query('UPDATE lawyer_rooms SET room_password_hash = ? WHERE id = ?', [
      hashSecret(password),
      roomId,
    ]);
    return { ok: true };
  }

  async addCase(sessionInfo, roomId, payload) {
    const id = `case-${crypto.randomUUID().slice(0, 8)}`;
    const caseNumber =
      String(payload.caseNumber || '').trim() || `REG-${Date.now().toString().slice(-5)}/JMT/2026`;
    const clientName = String(payload.clientName || '').trim();
    const opposingParty = String(payload.opposingParty || '').trim() || '-';
    const category = String(payload.category || 'Perdata').trim();
    const court = String(payload.court || 'PN Jakarta Pusat').trim();
    const status = String(payload.status || 'Konsultasi Awal').trim();
    const nextHearingDate = String(payload.nextHearingDate || '').trim();
    const disputeValue = String(payload.disputeValue || '-').trim();
    const summary = String(payload.summary || '').trim();

    await this.pool.query(
      `INSERT INTO legal_cases (id, room_id, case_number, client_name, opposing_party, category, court, status, next_hearing_date, dispute_value, summary, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        roomId,
        caseNumber,
        clientName,
        opposingParty,
        category,
        court,
        status,
        nextHearingDate,
        disputeValue,
        summary,
        sessionInfo.user.name,
      ]
    );

    return {
      id,
      roomId,
      caseNumber,
      clientName,
      opposingParty,
      category,
      court,
      status,
      nextHearingDate,
      disputeValue,
      summary,
      createdAt: new Date().toISOString(),
      updatedBy: sessionInfo.user.name,
    };
  }

  async updateCaseStatus(caseId, status) {
    const [result] = await this.pool.query('UPDATE legal_cases SET status = ? WHERE id = ?', [
      status,
      caseId,
    ]);
    if (result.affectedRows === 0) return null;
    const [rows] = await this.pool.query('SELECT * FROM legal_cases WHERE id = ? LIMIT 1', [
      caseId,
    ]);
    const c = rows[0];
    return {
      id: c.id,
      roomId: c.room_id,
      caseNumber: c.case_number,
      clientName: c.client_name,
      opposingParty: c.opposing_party,
      category: c.category,
      court: c.court,
      status: c.status,
      nextHearingDate: c.next_hearing_date,
      disputeValue: c.dispute_value,
      summary: c.summary,
      createdAt: c.created_at,
      updatedBy: c.updated_by,
    };
  }

  async getDraftAttachment(draftId) {
    const [rows] = await this.pool.query(
      `SELECT d.room_id, dd.original_file_name, dd.stored_file_name, dd.access_level
       FROM legal_drafts d
       JOIN legal_document_details dd ON dd.draft_id = d.id
       WHERE d.id = ? LIMIT 1`,
      [draftId]
    );
    return rows[0] || null;
  }

  async addDraft(sessionInfo, roomId, payload) {
    const id = `draft-${crypto.randomUUID().slice(0, 8)}`;
    const title = String(payload.title || '').trim();
    const docType = String(payload.docType || 'Legal Opinion').trim();
    const legalBasis = String(payload.legalBasis || '').trim();
    const content = String(payload.content || '').trim();
    const evidenceList = String(payload.evidenceList || '').trim();
    const reviewStatus = payload.submitForReview ? 'Menunggu Review' : 'Draft';

    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      if (payload.caseId) {
        const [caseRows] = await connection.query(
          'SELECT id FROM legal_cases WHERE id = ? AND room_id = ? LIMIT 1',
          [payload.caseId, roomId]
        );
        if (!caseRows.length) throw new Error('Perkara yang dipilih tidak ditemukan di ruang kerja ini.');
      }
      await connection.query(
        `INSERT INTO legal_drafts (id, room_id, case_id, title, doc_type, legal_basis, content, evidence_list, review_status, head_lawyer_note, author_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          roomId,
          payload.caseId || null,
          title,
          docType,
          legalBasis,
          content,
          evidenceList,
          reviewStatus,
          '',
          sessionInfo.user.name,
        ]
      );
      if (payload.documentDetails) {
        const details = payload.documentDetails;
        await connection.query(
          `INSERT INTO legal_document_details
            (draft_id, document_number, document_date, access_level, description, original_file_name, stored_file_name, file_size)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            details.documentNumber,
            details.documentDate,
            details.accessLevel,
            details.description,
            details.originalFileName,
            details.storedFileName,
            details.fileSize,
          ]
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

    if (reviewStatus === 'Menunggu Review') {
      const [recipients] = await this.pool.query(
        `SELECT u.id FROM users u WHERE u.role = 'KEPALA_PENGACARA'`
      );
      const message = `${sessionInfo.user.name} mengirim “${title}” untuk ditinjau.`;
      for (const recipient of recipients) {
        await this.pool.query(
          `INSERT IGNORE INTO office_notifications
            (id, recipient_user_id, type, title, message, entity_id, room_id)
           VALUES (?, ?, 'DRAFT_SUBMITTED', 'Berkas baru menunggu review', ?, ?, ?)`,
          [`notification-${crypto.randomUUID()}`, recipient.id, message, id, roomId]
        );
      }
    }

    return {
      id,
      roomId,
      caseId: payload.caseId || null,
      title,
      docType,
      legalBasis,
      content,
      evidenceList,
      reviewStatus,
      headLawyerNote: '',
      authorName: sessionInfo.user.name,
      updatedAt: new Date().toISOString(),
      ...(payload.documentDetails
        ? {
            documentNumber: payload.documentDetails.documentNumber,
            documentDate: payload.documentDetails.documentDate,
            accessLevel: payload.documentDetails.accessLevel,
            description: payload.documentDetails.description,
            fileName: payload.documentDetails.originalFileName,
            fileSize: payload.documentDetails.fileSize,
          }
        : {}),
    };
  }

  async reviewDraft(draftId, reviewStatus, headLawyerNote) {
    const [result] = await this.pool.query(
      'UPDATE legal_drafts SET review_status = ?, head_lawyer_note = ? WHERE id = ?',
      [reviewStatus, String(headLawyerNote || '').trim(), draftId]
    );
    if (result.affectedRows === 0) return null;
    const [rows] = await this.pool.query('SELECT * FROM legal_drafts WHERE id = ? LIMIT 1', [
      draftId,
    ]);
    const d = rows[0];
    const [rooms] = await this.pool.query(
      'SELECT owner_id FROM lawyer_rooms WHERE id = ? LIMIT 1',
      [d.room_id]
    );
    const recipientId = rooms[0]?.owner_id;
    if (recipientId) {
      const statusKey = d.review_status.replace(/[^a-z0-9]+/gi, '_').toUpperCase();
      const title = d.review_status === 'Disetujui'
        ? 'Berkas hukum disetujui'
        : d.review_status === 'Revisi'
          ? 'Berkas hukum perlu revisi'
          : `Status berkas: ${d.review_status}`;
      const message = `Berkas “${d.title}” diperbarui menjadi ${d.review_status}.`;
      await this.pool.query(
        `INSERT IGNORE INTO office_notifications
          (id, recipient_user_id, type, title, message, entity_id, room_id)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          `notification-${crypto.randomUUID()}`,
          recipientId,
          `DRAFT_REVIEW_${statusKey}`,
          title,
          message,
          d.id,
          d.room_id,
        ]
      );
    }

    return {
      id: d.id,
      roomId: d.room_id,
      caseId: d.case_id,
      title: d.title,
      docType: d.doc_type,
      legalBasis: d.legal_basis,
      content: d.content,
      evidenceList: d.evidence_list,
      reviewStatus: d.review_status,
      headLawyerNote: d.head_lawyer_note,
      authorName: d.author_name,
      updatedAt: d.updated_at,
    };
  }

  async listNotifications(userId) {
    const [rows] = await this.pool.query(
      `SELECT n.id, n.type, n.title, n.message, n.entity_id, n.room_id, n.is_read, n.created_at,
        r.room_number, r.name AS room_name
       FROM office_notifications n
       JOIN lawyer_rooms r ON r.id = n.room_id
       WHERE n.recipient_user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 50`,
      [userId]
    );
    return rows.map((row) => ({
      id: row.id,
      type: row.type,
      title: row.title,
      message: row.message,
      entityId: row.entity_id,
      roomId: row.room_id,
      roomNumber: row.room_number,
      roomName: row.room_name,
      isRead: Boolean(row.is_read),
      createdAt: row.created_at,
    }));
  }

  async markNotificationRead(userId, notificationId) {
    const [result] = await this.pool.query(
      `UPDATE office_notifications SET is_read = 1, read_at = COALESCE(read_at, NOW())
       WHERE id = ? AND recipient_user_id = ?`,
      [notificationId, userId]
    );
    return result.affectedRows > 0;
  }

  async markAllNotificationsRead(userId) {
    const [result] = await this.pool.query(
      `UPDATE office_notifications SET is_read = 1, read_at = COALESCE(read_at, NOW())
       WHERE recipient_user_id = ? AND is_read = 0`,
      [userId]
    );
    return result.affectedRows;
  }

  async addWorkLog(sessionInfo, roomId, payload) {
    const id = `log-${crypto.randomUUID().slice(0, 8)}`;
    const caseNumber = String(payload.caseNumber || 'Umum').trim();
    const activity = String(payload.activity || '').trim();
    const hours = Number(payload.hours) || 1;
    const billable = Boolean(payload.billable ?? true);
    const workDate = String(payload.date || new Date().toISOString().slice(0, 10));

    await this.pool.query(
      `INSERT INTO work_logs (id, room_id, case_number, activity, hours, billable, author_name, work_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, roomId, caseNumber, activity, hours, billable ? 1 : 0, sessionInfo.user.name, workDate]
    );

    return {
      id,
      roomId,
      caseNumber,
      activity,
      hours,
      billable,
      authorName: sessionInfo.user.name,
      date: workDate,
    };
  }

  async addCourtHearing(sessionInfo, roomId, payload) {
    const [caseRows] = await this.pool.query(
      'SELECT case_number FROM legal_cases WHERE id = ? AND room_id = ? LIMIT 1',
      [payload.caseId, roomId]
    );
    if (!caseRows.length) return null;

    const id = `hearing-${crypto.randomUUID().slice(0, 8)}`;
    const caseNumber = String(payload.caseNumber || caseRows[0].case_number).trim();
    const hearing = {
      id,
      roomId,
      caseId: payload.caseId,
      caseNumber,
      court: String(payload.court).trim(),
      courtroom: String(payload.courtroom || '').trim(),
      agenda: String(payload.agenda).trim(),
      judge: String(payload.judge || '').trim(),
      hearingDate: String(payload.hearingDate),
      startTime: String(payload.startTime),
      endTime: String(payload.endTime),
      attendees: payload.attendees,
      notes: String(payload.notes || '').trim(),
      createdBy: sessionInfo.user.name,
    };

    await this.pool.query(
      `INSERT INTO court_hearings
        (id, room_id, case_id, case_number, court, courtroom, agenda, judge, hearing_date, start_time, end_time, attendees_json, notes, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        roomId,
        hearing.caseId,
        hearing.caseNumber,
        hearing.court,
        hearing.courtroom,
        hearing.agenda,
        hearing.judge,
        hearing.hearingDate,
        hearing.startTime,
        hearing.endTime,
        JSON.stringify(hearing.attendees),
        hearing.notes,
        hearing.createdBy,
      ]
    );

    return { ...hearing, createdAt: new Date().toISOString() };
  }

  async getHeadOverview() {
    const [rooms] = await this.queryWithTimeout(
      `SELECT r.id, r.room_number, r.name, r.division, u.name AS owner_name, u.title AS owner_title,
        (SELECT COUNT(*) FROM legal_cases c WHERE c.room_id = r.id) AS case_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id) AS draft_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.review_status = 'Menunggu Review') AS pending_review_count,
        (SELECT COALESCE(SUM(w.hours), 0) FROM work_logs w WHERE w.room_id = r.id AND w.billable = 1) AS total_billable_hours
       FROM lawyer_rooms r
       JOIN users u ON u.id = r.owner_id
       ORDER BY r.room_number ASC`
    );

    const [totals] = await this.queryWithTimeout(
      `SELECT
        (SELECT COUNT(*) FROM legal_cases) AS total_cases,
        (SELECT COUNT(*) FROM legal_drafts) AS total_drafts,
        (SELECT COUNT(*) FROM legal_drafts WHERE review_status = 'Menunggu Review') AS pending_review_count`
    );

    const [pendingDrafts] = await this.queryWithTimeout(
      `SELECT d.*, r.name AS room_name, r.room_number
       FROM legal_drafts d
       JOIN lawyer_rooms r ON r.id = d.room_id
       WHERE d.review_status IN ('Menunggu Review', 'Revisi')
       ORDER BY d.updated_at DESC`
    );

    return {
      totalCases: Number(totals[0].total_cases),
      totalDrafts: Number(totals[0].total_drafts),
      pendingReviewCount: Number(totals[0].pending_review_count),
      rooms: rooms.map((r) => ({
        id: r.id,
        roomNumber: r.room_number,
        name: r.name,
        division: r.division,
        ownerName: r.owner_name,
        ownerTitle: r.owner_title,
        caseCount: Number(r.case_count),
        draftCount: Number(r.draft_count),
        pendingReviewCount: Number(r.pending_review_count),
        totalBillableHours: Number(r.total_billable_hours),
      })),
      pendingDrafts: pendingDrafts.map((d) => ({
        id: d.id,
        roomId: d.room_id,
        caseId: d.case_id,
        title: d.title,
        docType: d.doc_type,
        legalBasis: d.legal_basis,
        content: d.content,
        evidenceList: d.evidence_list,
        reviewStatus: d.review_status,
        headLawyerNote: d.head_lawyer_note,
        authorName: d.author_name,
        updatedAt: d.updated_at,
        roomName: d.room_name,
        roomNumber: d.room_number,
      })),
    };
  }

  async listMeetingRooms() {
    const [rows] = await this.pool.query('SELECT * FROM meeting_rooms ORDER BY created_at DESC');
    return rows.map((m) => ({
      id: m.id,
      title: m.title,
      hostName: m.host_name,
      category: m.category,
      isConfidential: Boolean(m.is_confidential),
      createdAt: m.created_at,
    }));
  }

  async createMeetingRoom(sessionInfo, payload) {
    const rawCode = String(payload.id || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    const id =
      rawCode || `JMT-${crypto.randomBytes(2).toString('hex').toUpperCase()}-${Date.now().toString().slice(-3)}`;

    const [existing] = await this.pool.query('SELECT * FROM meeting_rooms WHERE id = ? LIMIT 1', [
      id,
    ]);
    if (existing[0]) {
      const m = existing[0];
      return {
        id: m.id,
        title: m.title,
        hostName: m.host_name,
        category: m.category,
        isConfidential: Boolean(m.is_confidential),
        createdAt: m.created_at,
      };
    }

    const title = String(payload.title || 'Rapat Hukum Jamtara').trim();
    const category = String(payload.category || 'Koordinasi Perkara').trim();
    const isConfidential = Boolean(payload.isConfidential ?? true);

    await this.pool.query(
      `INSERT INTO meeting_rooms (id, title, host_name, category, is_confidential)
       VALUES (?, ?, ?, ?, ?)`,
      [id, title, sessionInfo.user.name, category, isConfidential ? 1 : 0]
    );

    return {
      id,
      title,
      hostName: sessionInfo.user.name,
      category,
      isConfidential,
      createdAt: new Date().toISOString(),
    };
  }

  async deleteMeetingRoom(id) {
    const [result] = await this.pool.query('DELETE FROM meeting_rooms WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}
