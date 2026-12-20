// Pembatas percobaan untuk endpoint yang memverifikasi rahasia (audit #5).
//
// Disimpan di memori proses. Aplikasi ini berjalan sebagai satu proses Node
// (lihat server/index.mjs), jadi satu Map sudah memadai. Bila nanti dijalankan
// multi-instance di belakang load balancer, ganti penyimpanan Map ini dengan
// penyimpanan bersama (Redis atau tabel MySQL) agar hitungan tetap konsisten.
//
// Semantik: setiap key punya jendela waktu (windowMs). Bila jumlah kegagalan
// mencapai maxFailures di dalam jendela, key dikunci selama lockoutMs. Setelah
// kunci habis, jatah percobaan kembali penuh. Login berhasil menghapus key.

const MINUTE = 60 * 1000;

export function createRateLimiter({
  maxFailures = 5,
  windowMs = 15 * MINUTE,
  lockoutMs = 15 * MINUTE,
  maxKeys = 5000,
  now = () => Date.now(),
} = {}) {
  if (!Number.isInteger(maxFailures) || maxFailures < 1) {
    throw new TypeError('maxFailures harus bilangan bulat >= 1.');
  }
  if (!(windowMs > 0) || !(lockoutMs > 0)) {
    throw new TypeError('windowMs dan lockoutMs harus lebih besar dari 0.');
  }
  if (!(maxKeys > 0)) {
    throw new TypeError('maxKeys harus lebih besar dari 0.');
  }

  const buckets = new Map();

  // Entri dianggap usang bila kuncinya sudah lewat, atau bila belum pernah
  // terkunci dan jendela percobaannya sudah lewat.
  function isStale(entry, nowMs) {
    if (entry.lockedUntil > nowMs) return false;
    if (entry.lockedUntil > 0) return true;
    return nowMs - entry.windowStart >= windowMs;
  }

  function enforceSizeLimit(nowMs) {
    if (buckets.size <= maxKeys) return;
    for (const [key, entry] of buckets) {
      if (buckets.size <= maxKeys) break;
      if (isStale(entry, nowMs)) buckets.delete(key);
    }
    // Map menjaga urutan penyisipan; buang yang paling tua bila masih penuh.
    while (buckets.size > maxKeys) {
      const oldestKey = buckets.keys().next().value;
      buckets.delete(oldestKey);
    }
  }

  function check(key) {
    const nowMs = now();
    const entry = buckets.get(key);
    if (!entry) return { allowed: true, retryAfterSeconds: 0 };

    if (entry.lockedUntil > nowMs) {
      return {
        allowed: false,
        retryAfterSeconds: Math.ceil((entry.lockedUntil - nowMs) / 1000),
      };
    }

    // Kunci sudah lewat, atau jendela percobaan sudah lewat: mulai dari nol.
    if (entry.lockedUntil > 0 || nowMs - entry.windowStart >= windowMs) {
      buckets.delete(key);
    }
    return { allowed: true, retryAfterSeconds: 0 };
  }

  function recordFailure(key) {
    const nowMs = now();
    let entry = buckets.get(key);

    if (entry && entry.lockedUntil > nowMs) {
      return {
        locked: true,
        retryAfterSeconds: Math.ceil((entry.lockedUntil - nowMs) / 1000),
      };
    }

    if (!entry || isStale(entry, nowMs)) {
      entry = { failures: 0, windowStart: nowMs, lockedUntil: 0 };
    }

    entry.failures += 1;
    let retryAfterSeconds = 0;
    if (entry.failures >= maxFailures) {
      entry.lockedUntil = nowMs + lockoutMs;
      entry.failures = 0;
      entry.windowStart = nowMs;
      retryAfterSeconds = Math.ceil(lockoutMs / 1000);
    }

    buckets.set(key, entry);
    enforceSizeLimit(nowMs);
    return { locked: entry.lockedUntil > nowMs, retryAfterSeconds };
  }

  function reset(key) {
    buckets.delete(key);
  }

  return {
    check,
    recordFailure,
    reset,
    size: () => buckets.size,
  };
}

export function formatRetryAfter(seconds) {
  if (seconds < 60) return `${seconds} detik`;
  return `${Math.ceil(seconds / 60)} menit`;
}

// Node melaporkan koneksi IPv4 sebagai `::ffff:1.2.3.4`. Tanpa normalisasi,
// klien yang sama bisa tercatat sebagai dua key berbeda.
function normalizeIp(ip) {
  const raw = String(ip || '').trim();
  const stripped = raw.startsWith('::ffff:') ? raw.slice(7) : raw;
  return stripped || 'unknown';
}

function isLoopbackIp(ip) {
  const normalized = normalizeIp(ip);
  return normalized === '::1' || normalized === '127.0.0.1' || normalized.startsWith('127.');
}

/**
 * @typedef {object} LoginGuardOptions
 * @property {number} [maxIpFailures]
 * @property {number} [maxAccountFailures]
 * @property {number} [windowMs]
 * @property {number} [ipLockoutMs]
 * @property {number} [accountLockoutMs]
 * @property {boolean} [trustLoopback]
 * @property {() => number} [now]
 */

/**
 * Pembatas login gabungan:
 *  - per alamat IP, untuk menahan satu host yang menebak banyak akun;
 *  - per username, untuk menahan penebakan paralel ke satu akun dari banyak IP.
 *
 * Pesan penolakan sengaja generik agar tidak membocorkan apakah username ada.
 *
 * Catatan operasional: `req.ip` di Express adalah alamat soket, kecuali bila
 * aplikasi berada di belakang reverse proxy dan `trust proxy` diaktifkan.
 * Jangan mengaktifkan `trust proxy` tanpa membatasi `X-Forwarded-For`, karena
 * klien bisa memalsukan header itu dan melewati hitungan per-IP. Bila memang
 * di belakang proxy, batas IP di bawah ini berlaku untuk proxy tersebut
 * (bersama), jadi naikkan `maxIpFailures` sesuai ukuran kantor — atau biarkan
 * `trustLoopback` menyala bila proxy berjalan di host yang sama.
 *
 * @param {LoginGuardOptions} [options]
 */
export function createLoginGuard({
  maxIpFailures = 30,
  maxAccountFailures = 5,
  windowMs = 15 * MINUTE,
  ipLockoutMs = 15 * MINUTE,
  accountLockoutMs = 5 * MINUTE,
  // Alamat loopback tidak dihitung per-IP. Saat `npm run dev`, Vite mem-proxy
  // seluruh request sehingga semua login tampak berasal dari 127.0.0.1; tanpa
  // pengecualian ini, salah sandi berulang saat pengembangan akan mengunci
  // seluruh mesin. Alamat loopback tidak bisa dipalsukan dari jaringan.
  trustLoopback = true,
  now,
} = {}) {
  const ipLimiter = createRateLimiter({
    maxFailures: maxIpFailures,
    windowMs,
    lockoutMs: ipLockoutMs,
    now,
  });
  const accountLimiter = createRateLimiter({
    maxFailures: maxAccountFailures,
    windowMs,
    lockoutMs: accountLockoutMs,
    now,
  });

  const normalizeUsername = (username) => String(username || '').trim().toLowerCase().slice(0, 120);
  const ipIsTracked = (ip) => !(trustLoopback && isLoopbackIp(ip));

  return {
    check(ip, username) {
      const ipResult = ipIsTracked(ip)
        ? ipLimiter.check(`ip:${normalizeIp(ip)}`)
        : { allowed: true, retryAfterSeconds: 0 };
      const normalized = normalizeUsername(username);
      const accountResult = normalized
        ? accountLimiter.check(`user:${normalized}`)
        : { allowed: true, retryAfterSeconds: 0 };

      if (ipResult.allowed && accountResult.allowed) {
        return { allowed: true, retryAfterSeconds: 0, message: '' };
      }
      const retryAfterSeconds = Math.max(ipResult.retryAfterSeconds, accountResult.retryAfterSeconds);
      return {
        allowed: false,
        retryAfterSeconds,
        message: `Terlalu banyak percobaan masuk. Coba lagi dalam ${formatRetryAfter(retryAfterSeconds)}.`,
      };
    },

    recordFailure(ip, username) {
      if (ipIsTracked(ip)) ipLimiter.recordFailure(`ip:${normalizeIp(ip)}`);
      const normalized = normalizeUsername(username);
      if (normalized) accountLimiter.recordFailure(`user:${normalized}`);
    },

    recordSuccess(ip, username) {
      if (ipIsTracked(ip)) ipLimiter.reset(`ip:${normalizeIp(ip)}`);
      const normalized = normalizeUsername(username);
      if (normalized) accountLimiter.reset(`user:${normalized}`);
    },
  };
}

/**
 * Pembatas percobaan sandi ruang kerja (POST /api/rooms/:roomId/enter).
 *
 * Dua lapis, mengikuti pola login:
 *  - per ruangan, untuk menahan tebakan sandi ke satu ruangan dari banyak host;
 *  - per alamat IP, untuk menahan satu host yang mencoba banyak ruangan.
 *
 * Loopback tidak dihitung per-IP karena proxy Vite saat `npm run dev` membuat
 * semua permintaan tampak berasal dari 127.0.0.1. Batas per-ruangan tetap
 * berjalan dan merupakan pertahanan utama.
 *
 * @param {object} [options]
 * @param {number} [options.maxRoomFailures]
 * @param {number} [options.maxIpFailures]
 * @param {number} [options.windowMs]
 * @param {number} [options.roomLockoutMs]
 * @param {number} [options.ipLockoutMs]
 * @param {boolean} [options.trustLoopback]
 * @param {() => number} [options.now]
 */
export function createRoomEntryGuard({
  maxRoomFailures = 15,
  maxIpFailures = 50,
  windowMs = 15 * MINUTE,
  roomLockoutMs = 15 * MINUTE,
  ipLockoutMs = 15 * MINUTE,
  trustLoopback = true,
  now,
} = {}) {
  const roomLimiter = createRateLimiter({
    maxFailures: maxRoomFailures,
    windowMs,
    lockoutMs: roomLockoutMs,
    now,
  });
  const ipLimiter = createRateLimiter({
    maxFailures: maxIpFailures,
    windowMs,
    lockoutMs: ipLockoutMs,
    now,
  });

  const ipIsTracked = (ip) => !(trustLoopback && isLoopbackIp(ip));
  const roomKey = (roomId) => `room:${String(roomId || '').slice(0, 64)}`;

  return {
    check(ip, roomId) {
      const roomResult = roomLimiter.check(roomKey(roomId));
      const ipResult = ipIsTracked(ip)
        ? ipLimiter.check(`ip:${normalizeIp(ip)}`)
        : { allowed: true, retryAfterSeconds: 0 };

      if (roomResult.allowed && ipResult.allowed) {
        return { allowed: true, retryAfterSeconds: 0, message: '' };
      }
      const retryAfterSeconds = Math.max(roomResult.retryAfterSeconds, ipResult.retryAfterSeconds);
      return {
        allowed: false,
        retryAfterSeconds,
        message: `Terlalu banyak percobaan sandi ruangan. Coba lagi dalam ${formatRetryAfter(retryAfterSeconds)}.`,
      };
    },

    recordFailure(ip, roomId) {
      roomLimiter.recordFailure(roomKey(roomId));
      if (ipIsTracked(ip)) ipLimiter.recordFailure(`ip:${normalizeIp(ip)}`);
    },

    recordSuccess(ip, roomId) {
      roomLimiter.reset(roomKey(roomId));
      if (ipIsTracked(ip)) ipLimiter.reset(`ip:${normalizeIp(ip)}`);
    },
  };
}
