import crypto from 'node:crypto';

const DEFAULT_STUN_URLS = ['stun:stun.l.google.com:19302'];
const DEFAULT_TURN_CREDENTIAL_TTL_SECONDS = 12 * 60 * 60;

function parseUrls(value, fallback = []) {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  return value.split(',').map((url) => url.trim()).filter(Boolean);
}

function parseTtl(value) {
  if (value === undefined || value === '') return DEFAULT_TURN_CREDENTIAL_TTL_SECONDS;
  const ttl = Number(value);
  if (!Number.isInteger(ttl) || ttl < 60 || ttl > 24 * 60 * 60) {
    throw new Error('TURN_CREDENTIAL_TTL_SECONDS harus bilangan bulat antara 60 dan 86400.');
  }
  return ttl;
}

export function createIceServerConfig(userId, env = process.env, now = Date.now()) {
  const stunUrls = parseUrls(env.STUN_URLS, DEFAULT_STUN_URLS);
  if (stunUrls.some((url) => !/^stuns?:/i.test(url))) {
    throw new Error('STUN_URLS hanya boleh berisi URL dengan skema stun: atau stuns:.');
  }

  const turnUrls = parseUrls(env.TURN_URLS);
  const sharedSecret = typeof env.TURN_SHARED_SECRET === 'string'
    ? env.TURN_SHARED_SECRET.trim()
    : '';

  if (turnUrls.length === 0) {
    if (sharedSecret) throw new Error('TURN_SHARED_SECRET memerlukan TURN_URLS.');
    return { iceServers: [{ urls: stunUrls }], turnAvailable: false };
  }
  if (turnUrls.some((url) => !/^turns?:/i.test(url))) {
    throw new Error('TURN_URLS hanya boleh berisi URL dengan skema turn: atau turns:.');
  }
  if (!sharedSecret) {
    throw new Error('TURN_URLS sudah diisi tetapi TURN_SHARED_SECRET belum dikonfigurasi.');
  }
  if (typeof userId !== 'string' || !userId.trim()) {
    throw new Error('ID pengguna diperlukan untuk membuat kredensial TURN sementara.');
  }

  const ttlSeconds = parseTtl(env.TURN_CREDENTIAL_TTL_SECONDS);
  const username = `${Math.floor(now / 1000) + ttlSeconds}:${userId}`;
  const credential = crypto
    .createHmac('sha1', sharedSecret)
    .update(username)
    .digest('base64');

  return {
    iceServers: [
      { urls: stunUrls },
      { urls: turnUrls, username, credential },
    ],
    turnAvailable: true,
  };
}
