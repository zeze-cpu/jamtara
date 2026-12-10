import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import { createIceServerConfig } from './ice-servers.mjs';

test('ICE config defaults to public STUN and reports TURN unavailable', () => {
  assert.deepEqual(createIceServerConfig('usr-test', {}), {
    iceServers: [{ urls: ['stun:stun.l.google.com:19302'] }],
    turnAvailable: false,
  });
});

test('ICE config returns temporary coturn REST credentials', () => {
  const now = 1_700_000_000_000;
  const result = createIceServerConfig('usr-test', {
    STUN_URLS: 'stun:stun.example.test:3478',
    TURN_URLS: 'turn:turn.example.test:3478?transport=udp,turns:turn.example.test:5349',
    TURN_SHARED_SECRET: 'server-only-secret',
    TURN_CREDENTIAL_TTL_SECONDS: '3600',
  }, now);

  const username = `${Math.floor(now / 1000) + 3600}:usr-test`;
  const credential = crypto
    .createHmac('sha1', 'server-only-secret')
    .update(username)
    .digest('base64');
  assert.deepEqual(result, {
    iceServers: [
      { urls: ['stun:stun.example.test:3478'] },
      {
        urls: ['turn:turn.example.test:3478?transport=udp', 'turns:turn.example.test:5349'],
        username,
        credential,
      },
    ],
    turnAvailable: true,
  });
});

test('ICE config rejects incomplete or invalid TURN settings', () => {
  assert.throws(
    () => createIceServerConfig('usr-test', { TURN_URLS: 'turn:turn.example.test:3478' }),
    /TURN_SHARED_SECRET belum dikonfigurasi/
  );
  assert.throws(
    () => createIceServerConfig('usr-test', { TURN_SHARED_SECRET: 'secret' }),
    /memerlukan TURN_URLS/
  );
  assert.throws(
    () => createIceServerConfig('usr-test', {
      TURN_URLS: 'turn:turn.example.test:3478',
      TURN_SHARED_SECRET: 'secret',
      TURN_CREDENTIAL_TTL_SECONDS: '30',
    }),
    /antara 60 dan 86400/
  );
  assert.throws(
    () => createIceServerConfig('usr-test', { STUN_URLS: 'https://example.test' }),
    /STUN_URLS/
  );
});
