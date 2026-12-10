// Handler login yang dipakai server/index.mjs.
//
// Dipisah dari index.mjs agar alur status (200 / 401 / 429) dan header
// `Retry-After` bisa diuji tanpa MySQL dan tanpa membuka port.

const INVALID_CREDENTIALS = 'Username atau password salah. Silakan periksa kembali.';

function sendTooManyAttempts(res, retryAfterSeconds, message) {
  res.setHeader('Retry-After', String(Math.max(1, retryAfterSeconds)));
  return res.status(429).json({ error: message });
}

/**
 * @param {object} deps
 * @param {object} deps.guard            Pembatas percobaan login (createLoginGuard).
 * @param {(username: string, password: string) => Promise<object|null>} deps.authenticate
 */
export function createLoginHandler({ guard, authenticate }) {
  return async function loginHandler(req, res, next) {
    try {
      const { username, password } = req.body || {};

      // Diperiksa sebelum hashing/query, sehingga akun yang sedang terkunci
      // tidak membebani scrypt maupun database.
      const gate = guard.check(req.ip, username);
      if (!gate.allowed) {
        return sendTooManyAttempts(res, gate.retryAfterSeconds, gate.message);
      }

      const result = await authenticate(username, password);
      if (!result) {
        guard.recordFailure(req.ip, username);
        // Kegagalan yang baru saja memicu kunci langsung dibalas 429, bukan 401,
        // supaya klien tahu harus menunggu alih-alih mencoba ulang.
        const locked = guard.check(req.ip, username);
        if (!locked.allowed) {
          return sendTooManyAttempts(res, locked.retryAfterSeconds, locked.message);
        }
        return res.status(401).json({ error: INVALID_CREDENTIALS });
      }

      guard.recordSuccess(req.ip, username);
      return res.json(result);
    } catch (err) {
      return next(err);
    }
  };
}
