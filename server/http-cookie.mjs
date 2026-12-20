// Utilitas cookie sesi tanpa dependensi tambahan (audit P1 #7).
//
// Token disimpan di cookie HttpOnly sehingga JavaScript halaman tidak dapat
// membacanya. SameSite=Lax menahan permintaan lintas situs, dan Secure dipakai
// di produksi (HTTPS). Di pengembangan HTTP, Secure harus dimatikan agar cookie
// tetap terkirim oleh browser.

export const SESSION_COOKIE_NAME = 'jamtara_session';
export const SESSION_TTL_SECONDS = 12 * 60 * 60;

/**
 * Membaca header `Cookie` menjadi Map nama -> nilai.
 *
 * @param {string | undefined | null} header
 * @returns {Map<string, string>}
 */
export function parseCookieHeader(header) {
  const cookies = new Map();
  if (typeof header !== 'string' || header.length === 0) return cookies;

  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator < 0) continue;
    const name = part.slice(0, separator).trim();
    if (!name) continue;
    const rawValue = part.slice(separator + 1).trim();
    try {
      cookies.set(name, decodeURIComponent(rawValue));
    } catch {
      cookies.set(name, rawValue);
    }
  }
  return cookies;
}

/**
 * Mengambil token sesi dari header `Cookie`. Nilai yang terlalu panjang
 * diabaikan agar tidak dipakai untuk query mahal.
 *
 * @param {string | undefined | null} header
 * @returns {string}
 */
export function getSessionTokenFromCookie(header) {
  const token = parseCookieHeader(header).get(SESSION_COOKIE_NAME) || '';
  return token.length > 0 && token.length <= 96 ? token : '';
}

/**
 * Membuat header Set-Cookie untuk login berhasil.
 *
 * @param {string} token
 * @param {{ remember?: boolean, secure?: boolean }} [options]
 * @returns {string}
 */
export function serializeSessionCookie(token, { remember = false, secure = false } = {}) {
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
  ];
  if (secure) parts.push('Secure');
  // "Ingat perangkat" menyimpan cookie selama masa sesi database (12 jam).
  // Tanpa itu, cookie menjadi session cookie yang hilang saat browser ditutup.
  if (remember) parts.push(`Max-Age=${SESSION_TTL_SECONDS}`);
  return parts.join('; ');
}

/**
 * Membuat header Set-Cookie untuk menghapus cookie sesi saat logout.
 *
 * @param {{ secure?: boolean }} [options]
 * @returns {string}
 */
export function serializeClearedSessionCookie({ secure = false } = {}) {
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  ];
  if (secure) parts.push('Secure');
  return parts.join('; ');
}
