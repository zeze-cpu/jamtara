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

function parseStringArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed)
      ? parsed.filter((item) => typeof item === 'string').map((item) => item.trim()).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}

/**
 * Bentuk ringkas dokumen untuk daftar workspace. Isi panjang sengaja tidak
 * disertakan; detail lengkap diambil lewat getDraftForSession() saat dibuka
 * (audit P2).
 *
 * @param {any} d
 */
function mapDraftSummary(d) {
  return {
    id: d.id,
    roomId: d.room_id,
    caseId: d.case_id,
    title: d.title,
    docType: d.doc_type,
    legalBasis: '',
    content: '',
    evidenceList: '',
    reviewStatus: d.review_status,
    headLawyerNote: d.head_lawyer_note || '',
    authorName: d.author_name,
    updatedAt: d.updated_at,
    documentNumber: d.document_number ?? undefined,
    documentDate: d.document_date ?? undefined,
    accessLevel: d.access_level ?? undefined,
    description: d.document_description ?? undefined,
    fileName: d.original_file_name ?? undefined,
    fileSize: d.file_size == null ? undefined : Number(d.file_size),
  };
}

/**
 * Detail lengkap satu dokumen, termasuk isi draf dan dasar hukum.
 *
 * @param {any} d
 */
function mapDraftDetail(d) {
  return {
    ...mapDraftSummary(d),
    legalBasis: d.legal_basis || '',
    content: d.content || '',
    evidenceList: d.evidence_list || '',
    archivedAt: d.archived_at ?? undefined,
  };
}

/** Halaman dan ukuran halaman dibatasi agar tidak bisa meminta seluruh tabel. */
export function parsePagination(query, { defaultPageSize = 20, maxPageSize = 100 } = {}) {
  const readPositiveInt = (value, fallback) => {
    const raw = Array.isArray(value) ? value[0] : value;
    const parsed = Number(raw);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
  };
  const page = readPositiveInt(query?.page, 1);
  const requested = readPositiveInt(query?.pageSize ?? query?.limit, defaultPageSize);
  const pageSize = Math.min(requested, maxPageSize);
  return { page, pageSize, offset: (page - 1) * pageSize };
}

/** Hanya nama berkas hasil unggahan aplikasi yang boleh dihapus otomatis. */
function isGeneratedUploadName(name) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|doc|docx|jpe?g|png)$/i.test(name);
}

/**
 * Hasil `query()` mysql2 bertipe union lebar (RowDataPacket[] | OkPacket |
 * ResultSetHeader | ...), sehingga `.map`, `.length`, dan `.affectedRows`
 * ditolak pemeriksa tipe walau aman saat runtime. Seluruh baris SQL di sini
 * memang tidak bertipe, jadi bentuk hasilnya dinyatakan longgar sekali di
 * sini alih-alih memberi cast di puluhan tempat pemakaian.
 *
 * @typedef {object} DbPool
 * @property {(sql: any, values?: any[]) => Promise<[any, any]>} query
 * @property {() => Promise<any>} getConnection
 */

export class JamtaraStore {
  constructor() {
    this.dbConfig = {
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD ?? '',
      database: process.env.DB_NAME || 'jamtara_office',
    };
    if (
      process.env.NODE_ENV !== 'development' &&
      (this.dbConfig.user === 'root' || !this.dbConfig.password)
    ) {
      throw new Error(
        'Kredensial database root atau tanpa sandi hanya diizinkan saat NODE_ENV=development. Gunakan DB_USER khusus dan DB_PASSWORD yang tidak kosong.'
      );
    }
    /** @type {DbPool | null} */
    this.pool = null;
    this.documentUploadDir = DOCUMENT_UPLOAD_DIR;
  }

  async init() {
    // Local development may create its configured database automatically.
    // Production databases (including Hostinger) must already exist and the
    // application user may only have permissions inside that database.
    if (process.env.NODE_ENV === 'development') {
      if (!/^[A-Za-z0-9_$-]+$/.test(this.dbConfig.database)) {
        throw new Error('DB_NAME berisi karakter yang tidak didukung.');
      }
      const databaseConn = await mysql.createConnection({
        host: this.dbConfig.host,
        port: this.dbConfig.port,
        user: this.dbConfig.user,
        password: this.dbConfig.password,
      });
      try {
        await databaseConn.query(
          `CREATE DATABASE IF NOT EXISTS \`${this.dbConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
      } finally {
        await databaseConn.end();
      }
    }

    // Run the schema against DB_NAME directly. Do not rely on a database name
    // embedded in the SQL file: hosted providers assign their own names.
    const bootstrapConn = await mysql.createConnection({
      host: this.dbConfig.host,
      port: this.dbConfig.port,
      user: this.dbConfig.user,
      password: this.dbConfig.password,
      database: this.dbConfig.database,
      multipleStatements: true,
    });
    try {
      const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
      await bootstrapConn.query(schemaSql);
      await this.ensureSchemaMigrations(bootstrapConn);
    } finally {
      await bootstrapConn.end();
    }

    /** @type {DbPool} */
    this.pool = mysql.createPool({
      ...this.dbConfig,
      waitForConnections: true,
      connectionLimit: 10,
      connectTimeout: 10000,
      dateStrings: true,
    });

    await this.seedIfEmpty();
  }

  async ensureSchemaMigrations(connection) {
    try {
      await connection.query('SELECT expires_at FROM user_sessions LIMIT 0');
    } catch (err) {
      if (err?.code !== 'ER_BAD_FIELD_ERROR') throw err;
      await connection.query(
        'ALTER TABLE `user_sessions` ADD COLUMN `expires_at` DATETIME NULL'
      );
    }
    await connection.query(
      'UPDATE `user_sessions` SET `expires_at` = DATE_ADD(NOW(), INTERVAL 12 HOUR) WHERE `expires_at` IS NULL'
    );

    try {
      await connection.query('SELECT host_user_id FROM meeting_rooms LIMIT 0');
    } catch (err) {
      if (err?.code !== 'ER_BAD_FIELD_ERROR') throw err;
      await connection.query(
        'ALTER TABLE `meeting_rooms` ADD COLUMN `host_user_id` VARCHAR(64) NULL AFTER `host_name`'
      );
    }
    await connection.query(
      `UPDATE \`meeting_rooms\` m
       JOIN (
         SELECT name, MIN(id) AS id
         FROM \`users\`
         GROUP BY name
         HAVING COUNT(*) = 1
       ) u ON u.name = m.host_name
       SET m.host_user_id = u.id
       WHERE m.host_user_id IS NULL`
    );

    try {
      await connection.query('SELECT team_members_json FROM legal_cases LIMIT 0');
    } catch (err) {
      if (err?.code !== 'ER_BAD_FIELD_ERROR') throw err;
      await connection.query(
        "ALTER TABLE `legal_cases` ADD COLUMN `team_members_json` TEXT NOT NULL DEFAULT '[]' AFTER `summary`"
      );
    }

    try {
      await connection.query('SELECT archived_at FROM legal_drafts LIMIT 0');
    } catch (err) {
      if (err?.code !== 'ER_BAD_FIELD_ERROR') throw err;
      await connection.query(
        `ALTER TABLE \`legal_drafts\`
         ADD COLUMN \`archived_at\` DATETIME NULL AFTER \`author_name\`,
         ADD COLUMN \`archived_by\` VARCHAR(64) NULL AFTER \`archived_at\`,
         ADD INDEX \`idx_drafts_archive\` (\`archived_at\`),
         ADD CONSTRAINT \`fk_drafts_archived_by\`
           FOREIGN KEY (\`archived_by\`) REFERENCES \`users\` (\`id\`) ON DELETE SET NULL`
      );
    }
  }

  async seedIfEmpty() {
    const [rows] = await this.pool.query('SELECT COUNT(*) AS total FROM users');
    if (rows[0].total > 0) return;
    if (process.env.NODE_ENV === 'production') {
      throw new Error('Pengisian akun demo dinonaktifkan pada mode produksi.');
    }
    if (process.env.SEED_DEMO_DATA !== 'true') {
      throw new Error(
        'Database belum memiliki pengguna. Untuk data demo lokal, set SEED_DEMO_DATA=true sebelum menjalankan server.'
      );
    }
    const demoPasswords = {
      head: process.env.DEMO_HEAD_PASSWORD,
      budi: process.env.DEMO_BUDI_PASSWORD,
      sari: process.env.DEMO_SARI_PASSWORD,
      dimas: process.env.DEMO_DIMAS_PASSWORD,
      room101: process.env.DEMO_ROOM_101_PASSWORD,
      room102: process.env.DEMO_ROOM_102_PASSWORD,
      room103: process.env.DEMO_ROOM_103_PASSWORD,
    };
    const invalidPasswords = Object.entries(demoPasswords)
      .filter(([, password]) => typeof password !== 'string' || password.length < 12)
      .map(([name]) => name);
    if (invalidPasswords.length > 0) {
      throw new Error(
        `Sandi demo lokal belum dikonfigurasi atau terlalu pendek: ${invalidPasswords.join(', ')}. Gunakan minimal 12 karakter.`
      );
    }

    const users = [
      [
        'usr-kepala',
        'hendra.wijaya',
        'Imran Pasaribu, S.H., M.H.',
        'KEPALA_PENGACARA',
        'Kepala Pengacara',
        'NIA-01.0042.PERADI',
        'Direksi & Supervisi Firma',
        null,
        hashSecret(demoPasswords.head),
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
        hashSecret(demoPasswords.budi),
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
        hashSecret(demoPasswords.sari),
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
        hashSecret(demoPasswords.dimas),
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
        'R-01',
        'Ruang Kerja 01 — Pidana & Litigasi',
        'Divisi Pidana & Litigasi',
        'usr-budi',
        'Penanganan perkara pidana umum/khusus, praperadilan, serta pembelaan di pengadilan negeri.',
        hashSecret(demoPasswords.room101),
      ],
      [
        'room-102',
        'R-02',
        'Ruang Kerja 02 — Korporasi & Kontrak',
        'Divisi Korporasi & Kontrak',
        'usr-sari',
        'Penyusunan kontrak komersial, uji tuntas hukum (legal due diligence), dan sengketa niaga.',
        hashSecret(demoPasswords.room102),
      ],
      [
        'room-103',
        'R-03',
        'Ruang Kerja 03 — Perdata & HAKI',
        'Divisi Perdata & HAKI',
        'usr-dimas',
        'Gugatan wanprestasi, perbuatan melawan hukum, sengketa pertanahan, dan hak kekayaan intelektual.',
        hashSecret(demoPasswords.room103),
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
      `INSERT INTO user_sessions (token, user_id, unlocked_rooms_json, expires_at)
       VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 12 HOUR))`,
      [token, user.id, JSON.stringify([])]
    );

    return {
      token,
      user: this.sanitizeUser(user),
    };
  }

  async changeAccountPassword(sessionInfo, currentPassword, newPassword) {
    if (sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return {
        ok: false,
        status: 403,
        error: 'Hanya Kepala Pengacara yang dapat mengubah sandi akun.',
      };
    }

    const [rows] = await this.pool.query(
      'SELECT password_hash FROM users WHERE id = ? LIMIT 1',
      [sessionInfo.user.id]
    );
    const user = rows[0];
    if (!user) {
      return { ok: false, status: 404, error: 'Akun tidak ditemukan.' };
    }
    if (!currentPassword || !verifySecret(String(currentPassword).trim(), user.password_hash)) {
      return { ok: false, status: 400, reason: 'INVALID_PASSWORD', error: 'Sandi saat ini tidak sesuai.' };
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

    await this.pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [
      hashSecret(password),
      sessionInfo.user.id,
    ]);
    // Cabut sesi lain agar token lama tidak tetap berlaku selama 12 jam
    // setelah sandi diganti (audit #10). Sesi yang sedang dipakai dipertahankan.
    await this.pool.query('DELETE FROM user_sessions WHERE user_id = ? AND token <> ?', [
      sessionInfo.user.id,
      sessionInfo.session.token || '',
    ]);
    return { ok: true };
  }

  async getSession(token) {
    if (!token) return null;
    const [rows] = await this.queryWithTimeout(
      `SELECT s.token, s.unlocked_rooms_json, u.*
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > NOW()
       LIMIT 1`,
      [token]
    );
    const row = rows[0];
    if (!row) return null;

    let unlockedArr;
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

  /**
   * Menghapus sesi yang sudah lewat masa berlakunya (audit P1 #12).
   * Dipanggil saat server mulai dan setiap jam oleh index.mjs.
   *
   * @returns {Promise<number>} jumlah baris yang dihapus
   */
  async cleanupExpiredSessions() {
    const [result] = await this.pool.query(
      'DELETE FROM user_sessions WHERE expires_at < NOW()'
    );
    return Number(result?.affectedRows || 0);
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
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.archived_at IS NULL) AS draft_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.archived_at IS NULL AND d.review_status = 'Menunggu Review') AS pending_review_count,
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
        reason: 'NOT_OWNER',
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
        reason: 'INVALID_PASSWORD',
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

  async hasRoomAccess(sessionInfo, roomId) {
    const { session, user } = sessionInfo;
    if (user.role === 'KEPALA_PENGACARA') return true;
    if (!roomId || !session.unlockedRooms.has(roomId)) return false;

    // Kepemilikan ditentukan oleh lawyer_rooms.owner_id agar konsisten dengan
    // enterRoom(), listRoomsForUser(), dan changeRoomPassword().
    const [rows] = await this.pool.query(
      'SELECT owner_id FROM lawyer_rooms WHERE id = ? LIMIT 1',
      [roomId]
    );
    return rows[0]?.owner_id === user.id;
  }

  async getRoomWorkspace(sessionInfo, roomId, pagination = {}) {
    const page = parsePagination(pagination, { defaultPageSize: 100, maxPageSize: 200 });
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
      'SELECT * FROM legal_cases WHERE room_id = ? ORDER BY created_at DESC LIMIT ? OFFSET ?',
      [roomId, page.pageSize + 1, page.offset]
    );
    const [draftRows] = await this.pool.query(
      `SELECT d.id, d.room_id, d.case_id, d.title, d.doc_type, d.review_status,
              d.head_lawyer_note, d.author_name, d.updated_at, d.archived_at,
              dd.document_number, dd.document_date, dd.access_level,
              dd.description AS document_description, dd.original_file_name,
              dd.stored_file_name, dd.file_size
       FROM legal_drafts d
       LEFT JOIN legal_document_details dd ON dd.draft_id = d.id
       WHERE d.room_id = ?
         AND d.archived_at IS NULL
         AND (dd.access_level IS NULL OR dd.access_level != 'Khusus Kepala Pengacara' OR ? = 'KEPALA_PENGACARA')
       ORDER BY d.updated_at DESC
       LIMIT ? OFFSET ?`,
      [roomId, sessionInfo.user.role, page.pageSize + 1, page.offset]
    );
    const [logRows] = await this.pool.query(
      'SELECT * FROM work_logs WHERE room_id = ? ORDER BY work_date DESC, created_at DESC LIMIT ? OFFSET ?',
      [roomId, page.pageSize + 1, page.offset]
    );
    const [hearingRows] = await this.pool.query(
      `SELECT h.*, COALESCE(NULLIF(h.case_number, ''), c.case_number, '') AS resolved_case_number
       FROM court_hearings h
       LEFT JOIN legal_cases c ON c.id = h.case_id
       WHERE h.room_id = ?
       ORDER BY h.hearing_date ASC, h.start_time ASC
       LIMIT ? OFFSET ?`,
      [roomId, page.pageSize + 1, page.offset]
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
      cases: caseRows.slice(0, page.pageSize).map((c) => ({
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
        teamMembers: parseStringArray(c.team_members_json),
        createdAt: c.created_at,
        updatedBy: c.updated_by,
      })),
      drafts: draftRows.slice(0, page.pageSize).map(mapDraftSummary),
      workLogs: logRows.slice(0, page.pageSize).map((l) => ({
        id: l.id,
        roomId: l.room_id,
        caseNumber: l.case_number,
        activity: l.activity,
        hours: Number(l.hours),
        billable: Boolean(l.billable),
        authorName: l.author_name,
        date: l.work_date,
      })),
      hearings: hearingRows.slice(0, page.pageSize).map((h) => ({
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
      pagination: {
        page: page.page,
        pageSize: page.pageSize,
        hasMore: {
          cases: caseRows.length > page.pageSize,
          drafts: draftRows.length > page.pageSize,
          workLogs: logRows.length > page.pageSize,
          hearings: hearingRows.length > page.pageSize,
        },
      },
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
      return { ok: false, status: 400, reason: 'INVALID_PASSWORD', error: 'Sandi saat ini tidak sesuai.' };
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
    // Sesi lain yang sebelumnya membuka ruangan ini harus memasukkan sandi baru.
    await this.clearUnlockedRoomFromOtherSessions(roomId, sessionInfo.session.token);
    return { ok: true };
  }

  /**
   * Menghapus satu ruangan dari daftar ruangan yang terbuka pada sesi lain.
   * Dipakai setelah sandi ruangan diganti agar sesi lama tidak tetap terbuka.
   *
   * @param {string} roomId
   * @param {string} [currentToken] token sesi yang sedang dipakai (dipertahankan)
   */
  async clearUnlockedRoomFromOtherSessions(roomId, currentToken) {
    if (!roomId) return;
    const [rows] = await this.pool.query(
      `SELECT token, unlocked_rooms_json
       FROM user_sessions
       WHERE token <> ? AND unlocked_rooms_json LIKE ?`,
      [currentToken || '', `%${roomId}%`]
    );
    for (const row of rows) {
      let rooms;
      try {
        rooms = JSON.parse(row.unlocked_rooms_json || '[]');
      } catch {
        rooms = [];
      }
      if (!Array.isArray(rooms) || !rooms.includes(roomId)) continue;
      const filtered = rooms.filter((id) => id !== roomId);
      await this.pool.query('UPDATE user_sessions SET unlocked_rooms_json = ? WHERE token = ?', [
        JSON.stringify(filtered),
        row.token,
      ]);
    }
  }

  async addCase(sessionInfo, roomId, payload) {
    const id = `case-${crypto.randomUUID().slice(0, 8)}`;
    const caseNumber =
      String(payload.caseNumber || '').trim() || `REG-${Date.now().toString().slice(-5)}/JMT/2026`;
    const clientName = String(payload.clientName || '').trim();
    const opposingParty = String(payload.opposingParty || '').trim() || '-';
    const category = String(payload.category || 'Perdata').trim();
    const court = String(payload.court || '').trim();
    const status = String(payload.status || 'Konsultasi Awal').trim();
    const nextHearingDate = String(payload.nextHearingDate || '').trim();
    const disputeValue = String(payload.disputeValue || '-').trim();
    const summary = String(payload.summary || '').trim();
    const teamMembers = Array.isArray(payload.teamMembers)
      ? payload.teamMembers.map((member) => String(member).trim()).filter(Boolean).slice(0, 30)
      : [];

    await this.pool.query(
      `INSERT INTO legal_cases (id, room_id, case_number, client_name, opposing_party, category, court, status, next_hearing_date, dispute_value, summary, team_members_json, updated_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        JSON.stringify(teamMembers),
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
      teamMembers,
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
      teamMembers: parseStringArray(c.team_members_json),
      createdAt: c.created_at,
      updatedBy: c.updated_by,
    };
  }

  async getCase(caseId) {
    const [rows] = await this.pool.query('SELECT * FROM legal_cases WHERE id = ? LIMIT 1', [caseId]);
    const c = rows[0];
    if (!c) return null;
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
      teamMembers: parseStringArray(c.team_members_json),
      createdAt: c.created_at,
      updatedBy: c.updated_by,
    };
  }

  async updateCase(sessionInfo, caseId, payload) {
    const connection = await this.pool.getConnection();
    try {
      await connection.beginTransaction();
      const [caseRows] = await connection.query(
        'SELECT room_id, case_number FROM legal_cases WHERE id = ? LIMIT 1 FOR UPDATE',
        [caseId]
      );
      if (!caseRows.length) {
        await connection.rollback();
        return null;
      }

      const currentCase = caseRows[0];
      const caseNumber = String(payload.caseNumber || '').trim();
      const teamMembers = Array.isArray(payload.teamMembers)
        ? payload.teamMembers.map((member) => String(member).trim()).filter(Boolean).slice(0, 30)
        : [];
      await connection.query(
        `UPDATE legal_cases
         SET case_number = ?, client_name = ?, opposing_party = ?, category = ?, court = ?,
             status = ?, next_hearing_date = ?, dispute_value = ?, summary = ?, team_members_json = ?, updated_by = ?
         WHERE id = ?`,
        [
          caseNumber,
          String(payload.clientName || '').trim(),
          String(payload.opposingParty || '').trim() || '-',
          String(payload.category || '').trim(),
          String(payload.court || '').trim(),
          String(payload.status || '').trim(),
          String(payload.nextHearingDate || '').trim(),
          String(payload.disputeValue || '').trim() || '-',
          String(payload.summary || '').trim(),
          JSON.stringify(teamMembers),
          sessionInfo.user.name,
          caseId,
        ]
      );
      if (currentCase.case_number !== caseNumber) {
        await connection.query(
          'UPDATE work_logs SET case_number = ? WHERE room_id = ? AND case_number = ?',
          [caseNumber, currentCase.room_id, currentCase.case_number]
        );
        await connection.query(
          'UPDATE court_hearings SET case_number = ? WHERE case_id = ?',
          [caseNumber, caseId]
        );
      }
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
    return this.getCase(caseId);
  }

  async deleteCase(caseId) {
    const [result] = await this.pool.query('DELETE FROM legal_cases WHERE id = ?', [caseId]);
    return result.affectedRows > 0;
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

  /**
   * Detail lengkap satu draf. Dipanggil hanya saat pengguna benar-benar
   * membuka dokumen, supaya daftar tidak mengirim seluruh isi draf (audit P2).
   */
  async getDraftDetail(sessionInfo, draftId) {
    const [rows] = await this.pool.query(
      `SELECT d.*, dd.document_number, dd.document_date, dd.access_level,
              dd.description AS document_description, dd.original_file_name,
              dd.stored_file_name, dd.file_size
       FROM legal_drafts d
       LEFT JOIN legal_document_details dd ON dd.draft_id = d.id
       WHERE d.id = ? LIMIT 1`,
      [draftId]
    );
    const row = rows[0];
    if (!row) return { ok: false, status: 404, error: 'Berkas hukum tidak ditemukan.' };
    if (!(await this.hasRoomAccess(sessionInfo, row.room_id))) {
      return { ok: false, status: 403, error: 'Anda tidak memiliki akses ke berkas ini.' };
    }
    if (row.access_level === 'Khusus Kepala Pengacara' &&
        sessionInfo.user.role !== 'KEPALA_PENGACARA') {
      return { ok: false, status: 403, error: 'Dokumen ini hanya dapat diakses Kepala Pengacara.' };
    }
    return { ok: true, draft: mapDraftDetail(row) };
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

    async archiveDraft(sessionInfo, draftId) {
      if (sessionInfo.user.role !== 'KEPALA_PENGACARA') {
        return { ok: false, status: 403, error: 'Hanya Kepala Pengacara yang dapat mengarsipkan dokumen.' };
      }
      const [rows] = await this.pool.query(
        'SELECT id, review_status, archived_at FROM legal_drafts WHERE id = ? LIMIT 1',
        [draftId]
      );
      const draft = rows[0];
      if (!draft) return { ok: false, status: 404, error: 'Dokumen tidak ditemukan.' };
      if (draft.archived_at) return { ok: false, status: 409, error: 'Dokumen sudah berada di arsip.' };
      if (draft.review_status !== 'Disetujui') {
        return { ok: false, status: 409, error: 'Hanya dokumen yang telah disetujui yang dapat diarsipkan.' };
      }

      const [result] = await this.pool.query(
        'UPDATE legal_drafts SET archived_at = NOW(), archived_by = ? WHERE id = ? AND archived_at IS NULL',
        [sessionInfo.user.id, draftId]
      );
      if (result.affectedRows === 0) return { ok: false, status: 409, error: 'Dokumen gagal diarsipkan.' };
      return { ok: true };
    }

    async restoreDraft(sessionInfo, draftId) {
      if (sessionInfo.user.role !== 'KEPALA_PENGACARA') {
        return { ok: false, status: 403, error: 'Hanya Kepala Pengacara yang dapat memulihkan dokumen.' };
      }
      const [result] = await this.pool.query(
        'UPDATE legal_drafts SET archived_at = NULL, archived_by = NULL WHERE id = ? AND archived_at IS NOT NULL',
        [draftId]
      );
      if (result.affectedRows === 0) {
        return { ok: false, status: 404, error: 'Dokumen arsip tidak ditemukan.' };
      }
      return { ok: true };
    }

    /**
     * Hapus draf beserta metadata lampirannya dan berkas fisiknya
     * (audit P2: tidak ada endpoint hapus draf / file yatim).
     */
    async deleteDraft(sessionInfo, draftId) {
      const [rows] = await this.pool.query(
        'SELECT id, room_id FROM legal_drafts WHERE id = ? LIMIT 1',
        [draftId]
      );
      const draft = rows[0];
      if (!draft) return { ok: false, status: 404, error: 'Dokumen tidak ditemukan.' };
      if (sessionInfo.user.role !== 'KEPALA_PENGACARA' &&
          !(await this.hasRoomAccess(sessionInfo, draft.room_id))) {
        return { ok: false, status: 403, error: 'Akses ruang kerja belum dibuka.' };
      }

      const [details] = await this.pool.query(
        'SELECT stored_file_name FROM legal_document_details WHERE draft_id = ? LIMIT 1',
        [draftId]
      );
      await this.pool.query('DELETE FROM legal_document_details WHERE draft_id = ?', [draftId]);
      const [result] = await this.pool.query('DELETE FROM legal_drafts WHERE id = ?', [draftId]);
      if (result.affectedRows === 0) {
        return { ok: false, status: 404, error: 'Dokumen tidak ditemukan.' };
      }

      const storedName = path.basename(String(details[0]?.stored_file_name || ''));
      let removedFile = false;
      if (storedName && isGeneratedUploadName(storedName)) {
        try {
          await fs.promises.unlink(path.join(this.documentUploadDir, storedName));
          removedFile = true;
        } catch (error) {
          if (error.code !== 'ENOENT') {
            console.error('[Draft deletion] Gagal menghapus lampiran:', error);
          }
        }
      }
      return { ok: true, removedFile };
    }

    /**
     * Bersihkan berkas unggahan yang tidak lagi direferensikan tabel
     * legal_document_details. Hanya nama berkas hasil generate aplikasi yang
     * dihapus, agar berkas lain di direktori tidak tersentuh.
     */
    async cleanupOrphanUploads() {
      let entries;
      try {
        entries = await fs.promises.readdir(this.documentUploadDir, { withFileTypes: true });
      } catch (error) {
        if (error.code === 'ENOENT') return { removed: 0, skipped: 0, errors: 0 };
        throw error;
      }

      const [rows] = await this.pool.query(
        'SELECT stored_file_name FROM legal_document_details WHERE stored_file_name IS NOT NULL AND stored_file_name <> ?',
        ['']
      );
      const referenced = new Set(
        rows.map((row) => path.basename(String(row.stored_file_name || ''))).filter(Boolean)
      );
      let removed = 0;
      let skipped = 0;
      let errors = 0;
      for (const entry of entries) {
        if (!entry.isFile() || !isGeneratedUploadName(entry.name) || referenced.has(entry.name)) {
          skipped += 1;
          continue;
        }
        try {
          await fs.promises.unlink(path.join(this.documentUploadDir, entry.name));
          removed += 1;
        } catch (error) {
          if (error.code === 'ENOENT') {
            skipped += 1;
          } else {
            errors += 1;
            console.error('[Upload cleanup] Gagal menghapus berkas:', error);
          }
        }
      }
      return { removed, skipped, errors };
    }

    async getArchive(pagination = {}) {
      const page = parsePagination(pagination, { defaultPageSize: 20, maxPageSize: 100 });
      const [documents] = await this.queryWithTimeout(
        `SELECT d.id, d.room_id, d.case_id, d.title, d.doc_type, d.review_status,
                d.author_name, d.archived_at, r.name AS room_name, r.room_number,
                c.case_number, c.client_name,
                dd.document_number, dd.document_date, dd.description AS document_description,
                dd.original_file_name, dd.file_size
         FROM legal_drafts d
         JOIN lawyer_rooms r ON r.id = d.room_id
         LEFT JOIN legal_cases c ON c.id = d.case_id
         LEFT JOIN legal_document_details dd ON dd.draft_id = d.id
         WHERE d.archived_at IS NOT NULL
         ORDER BY d.archived_at DESC
         LIMIT ? OFFSET ?`,
        [page.pageSize, page.offset]
      );
      const [summary] = await this.queryWithTimeout(
        `SELECT
           (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NOT NULL) AS total_archived,
           (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NOT NULL AND review_status = 'Disetujui') AS available_for_review,
           (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NULL) AS active_documents,
           (SELECT COALESCE(SUM(dd.file_size), 0)
            FROM legal_drafts d
            JOIN legal_document_details dd ON dd.draft_id = d.id
            WHERE d.archived_at IS NOT NULL) AS storage_bytes`
      );

      return {
        documents: documents.map((document) => ({
          id: document.id,
          roomId: document.room_id,
          roomName: document.room_name,
          roomNumber: document.room_number,
          caseId: document.case_id,
          caseNumber: document.case_number || '',
          clientName: document.client_name || '',
          title: document.title,
          docType: document.doc_type,
          reviewStatus: document.review_status,
          authorName: document.author_name,
          archivedAt: document.archived_at,
          documentNumber: document.document_number ?? undefined,
          documentDate: document.document_date ?? undefined,
          description: document.document_description ?? undefined,
          fileName: document.original_file_name ?? undefined,
          fileSize: document.file_size == null ? undefined : Number(document.file_size),
        })),
        totalArchived: Number(summary[0].total_archived),
        availableForReview: Number(summary[0].available_for_review),
        activeDocuments: Number(summary[0].active_documents),
        storageBytes: Number(summary[0].storage_bytes),
        pagination: {
          page: page.page,
          pageSize: page.pageSize,
          total: Number(summary[0].total_archived),
          totalPages: Math.max(1, Math.ceil(Number(summary[0].total_archived) / page.pageSize)),
        },
      };
    }

  async listNotifications(userId, pagination = {}) {
    const page = parsePagination(pagination, { defaultPageSize: 50, maxPageSize: 100 });
    const [rows] = await this.pool.query(
      `SELECT n.id, n.type, n.title, n.message, n.entity_id, n.room_id, n.is_read, n.created_at,
        r.room_number, r.name AS room_name
       FROM office_notifications n
       JOIN lawyer_rooms r ON r.id = n.room_id
       WHERE n.recipient_user_id = ?
       ORDER BY n.created_at DESC
       LIMIT ? OFFSET ?`,
      [userId, page.pageSize, page.offset]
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

  async countNotifications(userId) {
    const [rows] = await this.pool.query(
      'SELECT COUNT(*) AS total FROM office_notifications WHERE recipient_user_id = ?',
      [userId]
    );
    return Number(rows[0]?.total || 0);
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
    const hours = payload.hours == null ? 1 : Number(payload.hours);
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

  async updateCourtHearing(sessionInfo, roomId, hearingId, payload) {
    const [existingHearings] = await this.pool.query(
      'SELECT id FROM court_hearings WHERE id = ? AND room_id = ? LIMIT 1',
      [hearingId, roomId]
    );
    if (!existingHearings.length) return null;

    const [caseRows] = await this.pool.query(
      'SELECT case_number FROM legal_cases WHERE id = ? AND room_id = ? LIMIT 1',
      [payload.caseId, roomId]
    );
    if (!caseRows.length) return null;

    const hearing = {
      id: hearingId,
      roomId,
      caseId: payload.caseId,
      caseNumber: String(payload.caseNumber || caseRows[0].case_number).trim(),
      court: String(payload.court).trim(),
      courtroom: String(payload.courtroom || '').trim(),
      agenda: String(payload.agenda).trim(),
      judge: String(payload.judge || '').trim(),
      hearingDate: String(payload.hearingDate),
      startTime: String(payload.startTime),
      endTime: String(payload.endTime),
      attendees: payload.attendees,
      notes: String(payload.notes || '').trim(),
    };

    await this.pool.query(
      `UPDATE court_hearings
       SET case_id = ?, case_number = ?, court = ?, courtroom = ?, agenda = ?, judge = ?,
           hearing_date = ?, start_time = ?, end_time = ?, attendees_json = ?, notes = ?
       WHERE id = ? AND room_id = ?`,
      [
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
        hearingId,
        roomId,
      ]
    );
    const [rows] = await this.pool.query(
      'SELECT created_by, created_at FROM court_hearings WHERE id = ? AND room_id = ? LIMIT 1',
      [hearingId, roomId]
    );
    return {
      ...hearing,
      createdBy: rows[0]?.created_by || sessionInfo.user.name,
      createdAt: rows[0]?.created_at || new Date().toISOString(),
    };
  }

  async deleteCourtHearing(roomId, hearingId) {
    const [result] = await this.pool.query(
      'DELETE FROM court_hearings WHERE id = ? AND room_id = ?',
      [hearingId, roomId]
    );
    return result.affectedRows > 0;
  }

  async getHeadOverview(pagination = {}) {
    const page = parsePagination(pagination, { defaultPageSize: 50, maxPageSize: 100 });
    const [rooms] = await this.queryWithTimeout(
      `SELECT r.id, r.room_number, r.name, r.division, u.name AS owner_name, u.title AS owner_title,
        (SELECT COUNT(*) FROM legal_cases c WHERE c.room_id = r.id) AS case_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.archived_at IS NULL) AS draft_count,
        (SELECT COUNT(*) FROM legal_drafts d WHERE d.room_id = r.id AND d.archived_at IS NULL AND d.review_status = 'Menunggu Review') AS pending_review_count,
        (SELECT COALESCE(SUM(w.hours), 0) FROM work_logs w WHERE w.room_id = r.id AND w.billable = 1) AS total_billable_hours
       FROM lawyer_rooms r
       JOIN users u ON u.id = r.owner_id
       ORDER BY r.room_number ASC`
    );

    const [totals] = await this.queryWithTimeout(
      `SELECT
        (SELECT COUNT(*) FROM legal_cases) AS total_cases,
        (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NULL) AS total_drafts,
        (SELECT COUNT(*) FROM legal_drafts WHERE archived_at IS NULL AND review_status = 'Menunggu Review') AS pending_review_count`
    );

    const [pendingDrafts] = await this.queryWithTimeout(
      `SELECT d.id, d.room_id, d.case_id, d.title, d.doc_type, d.review_status,
              d.head_lawyer_note, d.author_name, d.updated_at,
              r.name AS room_name, r.room_number,
              c.case_number, c.client_name,
              dd.document_number, dd.description AS document_description,
              dd.original_file_name, dd.file_size
       FROM legal_drafts d
       JOIN lawyer_rooms r ON r.id = d.room_id
       LEFT JOIN legal_cases c ON c.id = d.case_id
       LEFT JOIN legal_document_details dd ON dd.draft_id = d.id
       WHERE d.archived_at IS NULL
         AND d.review_status IN ('Menunggu Review', 'Revisi', 'Disetujui')
       ORDER BY d.updated_at DESC
       LIMIT ? OFFSET ?`,
      [page.pageSize + 1, page.offset]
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
      pendingDrafts: pendingDrafts.slice(0, page.pageSize).map((d) => ({
        ...mapDraftSummary(d),
        roomName: d.room_name,
        roomNumber: d.room_number,
        caseNumber: d.case_number || '',
        clientName: d.client_name || '',
        documentNumber: d.document_number || '',
        description: d.document_description || '',
        fileName: d.original_file_name || '',
      })),
      pagination: {
        page: page.page,
        pageSize: page.pageSize,
        hasMore: pendingDrafts.length > page.pageSize,
      },
    };
  }

  async getTeamPerformanceReport(start, end) {
    const datePattern = /^\d{4}-\d{2}-\d{2}$/;
    const isValidDate = (value) => {
      if (!datePattern.test(value)) return false;
      const parsed = new Date(`${value}T00:00:00.000Z`);
      return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
    };
    if (!isValidDate(start) || !isValidDate(end) || start > end) {
      /** @type {Error & { status?: number }} */
      const error = new Error('Rentang tanggal laporan tidak valid.');
      error.status = 400;
      throw error;
    }

    const [rows] = await this.queryWithTimeout(
      `SELECT u.name AS advocate_name, u.title AS advocate_title,
        (SELECT COUNT(*) FROM lawyer_rooms r
          JOIN legal_cases c ON c.room_id = r.id
          WHERE r.owner_id = u.id
            AND c.status NOT LIKE '%Selesai%'
            AND c.status NOT LIKE '%Putusan%') AS active_cases,
        (SELECT COUNT(*) FROM lawyer_rooms r
          JOIN legal_cases c ON c.room_id = r.id
          WHERE r.owner_id = u.id
            AND (c.status LIKE '%Selesai%' OR c.status LIKE '%Putusan%')) AS completed_cases,
        (SELECT COUNT(*) FROM lawyer_rooms r
          JOIN legal_drafts d ON d.room_id = r.id
          WHERE r.owner_id = u.id
            AND d.updated_at >= ?
            AND d.updated_at < DATE_ADD(?, INTERVAL 1 DAY)) AS document_count,
        (SELECT COUNT(*) FROM lawyer_rooms r
          JOIN court_hearings h ON h.room_id = r.id
          WHERE r.owner_id = u.id
            AND h.hearing_date >= ?
            AND h.hearing_date <= ?) AS hearing_count,
        (SELECT COUNT(*) FROM lawyer_rooms r
          JOIN work_logs w ON w.room_id = r.id
          WHERE r.owner_id = u.id
            AND w.work_date >= ?
            AND w.work_date <= ?) AS work_log_count,
        (SELECT COALESCE(SUM(w.hours), 0) FROM lawyer_rooms r
          JOIN work_logs w ON w.room_id = r.id
          WHERE r.owner_id = u.id
            AND w.work_date >= ? AND w.work_date <= ?) AS total_hours,
        (SELECT COALESCE(SUM(w.hours), 0) FROM lawyer_rooms r
          JOIN work_logs w ON w.room_id = r.id
          WHERE r.owner_id = u.id AND w.billable = 1
            AND w.work_date >= ? AND w.work_date <= ?) AS billable_hours,
        (SELECT COALESCE(SUM(w.hours), 0) FROM lawyer_rooms r
          JOIN work_logs w ON w.room_id = r.id
          WHERE r.owner_id = u.id AND w.billable = 0
            AND w.work_date >= ? AND w.work_date <= ?) AS internal_hours
       FROM users u
       WHERE u.role = 'PENGACARA'
       ORDER BY u.name ASC`,
      [
        start, end, start, end, start, end,
        start, end, start, end, start, end,
      ]
    );

    const mappedRows = rows.map((row) => ({
      advocateName: row.advocate_name,
      advocateTitle: row.advocate_title,
      activeCases: Number(row.active_cases),
      completedCases: Number(row.completed_cases),
      documentCount: Number(row.document_count),
      hearingCount: Number(row.hearing_count),
      workLogCount: Number(row.work_log_count),
      totalHours: Number(row.total_hours),
      billableHours: Number(row.billable_hours),
      internalHours: Number(row.internal_hours),
    }));

    const totals = mappedRows.reduce(
      (sum, row) => ({
        activeCases: sum.activeCases + row.activeCases,
        completedCases: sum.completedCases + row.completedCases,
        documentCount: sum.documentCount + row.documentCount,
        hearingCount: sum.hearingCount + row.hearingCount,
        workLogCount: sum.workLogCount + row.workLogCount,
        totalHours: sum.totalHours + row.totalHours,
        billableHours: sum.billableHours + row.billableHours,
        internalHours: sum.internalHours + row.internalHours,
      }),
      {
        activeCases: 0,
        completedCases: 0,
        documentCount: 0,
        hearingCount: 0,
        workLogCount: 0,
        totalHours: 0,
        billableHours: 0,
        internalHours: 0,
      }
    );

    return {
      period: { start, end },
      rows: mappedRows,
      totals,
    };
  }

  async listMeetingRooms(sessionInfo) {
    const isHead = sessionInfo?.user?.role === 'KEPALA_PENGACARA';
    // Kepala Pengacara melihat semua rapat. Pengacara melihat rapat yang ia
    // selenggarakan atau yang ia diundang ke dalamnya (audit P1).
    const [rows] = isHead
      ? await this.pool.query('SELECT * FROM meeting_rooms ORDER BY created_at DESC')
      : await this.pool.query(
          `SELECT * FROM meeting_rooms
           WHERE host_user_id = ?
              OR id IN (SELECT meeting_id FROM meeting_participants WHERE user_id = ?)
           ORDER BY created_at DESC`,
          [sessionInfo.user.id, sessionInfo.user.id]
        );
    return rows.map((m) => ({
      id: m.id,
      title: m.title,
      hostName: m.host_name,
      hostUserId: m.host_user_id || null,
      category: m.category,
      isConfidential: Boolean(m.is_confidential),
      createdAt: m.created_at,
    }));
  }

  /**
   * Mengambil detail satu rapat bila sesi ini berhak bergabung.
   * Dipakai oleh alur "Gabung dengan kode" di lobi rapat.
   *
   * @param {any} sessionInfo
   * @param {string} id
   */
  async findMeetingForSession(sessionInfo, id) {
    const meeting = await this.getMeetingRoom(id);
    if (!meeting) {
      return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    }
    if (!(await this.canAccessMeetingRoom(sessionInfo, meeting))) {
      return {
        ok: false,
        status: 403,
        error: 'Anda tidak memiliki akses ke meeting ini. Minta host mengundang Anda terlebih dahulu.',
      };
    }
    const [rows] = await this.pool.query(
      'SELECT * FROM meeting_rooms WHERE id = ? LIMIT 1',
      [id]
    );
    const row = rows[0];
    if (!row) {
      return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    }
    return {
      ok: true,
      meeting: {
        id: row.id,
        title: row.title,
        hostName: row.host_name,
        hostUserId: row.host_user_id || null,
        category: row.category,
        isConfidential: Boolean(row.is_confidential),
        createdAt: row.created_at,
      },
    };
  }

  async listMeetingInviteCandidates(sessionInfo, meetingId) {
    const meeting = await this.getMeetingRoom(meetingId);
    if (!meeting) return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    const isHostOrHead =
      sessionInfo.user.role === 'KEPALA_PENGACARA' ||
      meeting.hostUserId === sessionInfo.user.id;
    if (!isHostOrHead) {
      return {
        ok: false,
        status: 403,
        error: 'Hanya host meeting atau Kepala Pengacara yang dapat mengundang peserta.',
      };
    }
    const [rows] = await this.pool.query(
      `SELECT id, name, title, role
       FROM users
       ORDER BY name ASC`
    );
    return {
      ok: true,
      candidates: rows.map((row) => ({
        id: row.id,
        name: row.name,
        title: row.title,
        role: row.role,
      })),
    };
  }

  async getMeetingRoom(id) {
    const [rows] = await this.pool.query(
      'SELECT id, host_user_id, is_confidential FROM meeting_rooms WHERE id = ? LIMIT 1',
      [id]
    );
    if (!rows[0]) return null;
    return {
      id: rows[0].id,
      hostUserId: rows[0].host_user_id,
      isConfidential: Boolean(rows[0].is_confidential),
    };
  }

  async createMeetingRoom(sessionInfo, payload) {
    const rawCode = String(payload.id || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');
    if (rawCode.length > 64) {
      return { ok: false, status: 400, error: 'Kode rapat maksimal 64 karakter.' };
    }
    // Kode rapat berfungsi sebagai kredensial bergabung, jadi harus cukup acak:
    // 6 byte acak (~2,8e14 kombinasi) tidak dapat ditebak secara praktis.
    const id = rawCode || `JMT-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    const [existing] = await this.pool.query(
      'SELECT id, host_user_id FROM meeting_rooms WHERE id = ? LIMIT 1',
      [id]
    );
    // Kode yang sudah dipakai TIDAK boleh membocorkan detail meeting milik orang lain.
    // Hanya host yang sama (atau Kepala Pengacara) yang boleh mendapatkannya kembali.
    if (existing[0]) {
      const isHead = sessionInfo.user.role === 'KEPALA_PENGACARA';
      if (!isHead && existing[0].host_user_id !== sessionInfo.user.id) {
        return {
          ok: false,
          status: 409,
          error: 'Kode rapat sudah digunakan. Silakan buat kode lain.',
        };
      }
      const [fullRows] = await this.pool.query(
        'SELECT * FROM meeting_rooms WHERE id = ? LIMIT 1',
        [id]
      );
      const m = fullRows[0];
      return {
        ok: true,
        meeting: {
          id: m.id,
          title: m.title,
          hostName: m.host_name,
          hostUserId: m.host_user_id || null,
          category: m.category,
          isConfidential: Boolean(m.is_confidential),
          createdAt: m.created_at,
        },
      };
    }

    const title = String(payload.title || 'Rapat Hukum Jamtara').trim();
    const category = String(payload.category || 'Koordinasi Perkara').trim();
    const isConfidential = Boolean(payload.isConfidential ?? true);

    await this.pool.query(
      `INSERT INTO meeting_rooms (id, title, host_name, host_user_id, category, is_confidential)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, title, sessionInfo.user.name, sessionInfo.user.id, category, isConfidential ? 1 : 0]
    );

    return {
      ok: true,
      meeting: {
        id,
        title,
        hostName: sessionInfo.user.name,
        hostUserId: sessionInfo.user.id,
        category,
        isConfidential,
        createdAt: new Date().toISOString(),
      },
    };
  }


  /**
   * Aturan tunggal siapa yang boleh bergabung ke sebuah meeting.
   * - Kepala Pengacara: selalu boleh (supervisi).
   * - Host meeting: selalu boleh.
   * - Peserta lain: bila rapat tidak rahasia, atau sudah diundang host.
   * Kode rapat adalah kredensial bergabung, tetapi tidak boleh memberi akses
   * ke rapat rahasia milik pengacara lain.
   */
  async canAccessMeetingRoom(sessionInfo, meeting) {
    if (!meeting) return false;
    if (sessionInfo.user.role === 'KEPALA_PENGACARA') return true;
    if (meeting.hostUserId && meeting.hostUserId === sessionInfo.user.id) return true;
    if (!meeting.isConfidential) return true;
    const [rows] = await this.pool.query(
      'SELECT 1 FROM meeting_participants WHERE meeting_id = ? AND user_id = ? LIMIT 1',
      [meeting.id, sessionInfo.user.id]
    );
    return rows.length > 0;
  }

  async listMeetingParticipants(sessionInfo, meetingId) {
    const meeting = await this.getMeetingRoom(meetingId);
    if (!meeting) return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    if (!(await this.canAccessMeetingRoom(sessionInfo, meeting))) {
      return { ok: false, status: 403, error: 'Anda tidak memiliki akses ke meeting ini.' };
    }
    const [rows] = await this.pool.query(
      `SELECT p.user_id, u.name, u.title, u.role, p.created_at
       FROM meeting_participants p
       JOIN users u ON u.id = p.user_id
       WHERE p.meeting_id = ?
       ORDER BY p.created_at ASC`,
      [meetingId]
    );
    return {
      ok: true,
      participants: rows.map((r) => ({
        userId: r.user_id,
        name: r.name,
        title: r.title,
        role: r.role,
        invitedAt: r.created_at,
      })),
    };
  }

  async inviteMeetingParticipant(sessionInfo, meetingId, userId) {
    const meeting = await this.getMeetingRoom(meetingId);
    if (!meeting) return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    const isHostOrHead =
      sessionInfo.user.role === 'KEPALA_PENGACARA' ||
      meeting.hostUserId === sessionInfo.user.id;
    if (!isHostOrHead) {
      return { ok: false, status: 403, error: 'Hanya host meeting atau Kepala Pengacara yang dapat mengundang peserta.' };
    }
    const targetId = String(userId || '').trim();
    if (!targetId) return { ok: false, status: 400, error: 'Peserta yang diundang tidak valid.' };
    const [users] = await this.pool.query('SELECT id FROM users WHERE id = ? LIMIT 1', [targetId]);
    if (!users.length) return { ok: false, status: 404, error: 'Pengguna tidak ditemukan.' };

    await this.pool.query(
      'INSERT IGNORE INTO meeting_participants (meeting_id, user_id, invited_by) VALUES (?, ?, ?)',
      [meetingId, targetId, sessionInfo.user.id]
    );
    return { ok: true };
  }

  async removeMeetingParticipant(sessionInfo, meetingId, userId) {
    const meeting = await this.getMeetingRoom(meetingId);
    if (!meeting) return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    const isHostOrHead =
      sessionInfo.user.role === 'KEPALA_PENGACARA' ||
      meeting.hostUserId === sessionInfo.user.id;
    if (!isHostOrHead) {
      return { ok: false, status: 403, error: 'Hanya host meeting atau Kepala Pengacara yang dapat mengeluarkan peserta.' };
    }
    await this.pool.query('DELETE FROM meeting_participants WHERE meeting_id = ? AND user_id = ?', [
      meetingId,
      String(userId || '').trim(),
    ]);
    return { ok: true };
  }

  async deleteMeetingRoom(id, sessionInfo) {
    const [rooms] = await this.pool.query(
      'SELECT host_user_id FROM meeting_rooms WHERE id = ? LIMIT 1',
      [id]
    );
    if (!rooms.length) {
      return { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
    }
    if (
      sessionInfo.user.role !== 'KEPALA_PENGACARA' &&
      rooms[0].host_user_id !== sessionInfo.user.id
    ) {
      return { ok: false, status: 403, error: 'Hanya host meeting atau Kepala Pengacara yang dapat menghapus meeting.' };
    }
    const [result] = await this.pool.query('DELETE FROM meeting_rooms WHERE id = ?', [id]);
    return result.affectedRows > 0
      ? { ok: true }
      : { ok: false, status: 404, error: 'Meeting tidak ditemukan.' };
  }
}
