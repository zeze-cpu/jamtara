// Kebijakan Origin untuk CORS (audit P1 #10).
//
// Dipisah dari index.mjs supaya bisa diuji tanpa menyalakan server/MySQL.
// Aturan: same-origin dan daftar CORS_ORIGIN selalu diizinkan. Saat development,
// origin loopback (Vite di port 5173, dll.) juga diizinkan karena proxy Vite
// mengganti header Host menjadi alamat API, sehingga pembandingan Host saja
// menolak permintaan POST yang sah dari browser.

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function firstValue(value) {
  return String(value || '').split(',')[0].trim();
}

function isLoopbackOrigin(origin) {
  try {
    return LOOPBACK_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
}

export function createOriginPolicy({ allowedOrigins = [], development = false } = {}) {
  const allowed = new Set(
    (Array.isArray(allowedOrigins) ? allowedOrigins : [allowedOrigins])
      .map((origin) => String(origin).trim())
      .filter(Boolean)
  );

  function requestOrigin(req) {
    const proto = firstValue(req?.get?.('x-forwarded-proto') || req?.protocol || 'http');
    const host = firstValue(req?.get?.('x-forwarded-host') || req?.get?.('host'));
    return host ? `${proto}://${host}` : '';
  }

  function isAllowed(origin, req) {
    if (!origin) return true;
    if (allowed.has(origin) || origin === requestOrigin(req)) return true;
    return development && isLoopbackOrigin(origin);
  }

  return { isAllowed, requestOrigin, origins: allowed };
}
