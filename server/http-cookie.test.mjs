import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSessionTokenFromCookie,
  parseCookieHeader,
  serializeClearedSessionCookie,
  serializeSessionCookie,
} from './http-cookie.mjs';

test('parseCookieHeader memisahkan nama dan nilai serta mendekode nilai', () => {
  const cookies = parseCookieHeader('a=1; jamtara_session=tok%2D123; kosong=; rusak');
  assert.equal(cookies.get('a'), '1');
  assert.equal(cookies.get('jamtara_session'), 'tok-123');
  assert.equal(cookies.get('kosong'), '');
  assert.equal(cookies.has('rusak'), false);
});

test('getSessionTokenFromCookie hanya menerima token dengan panjang wajar', () => {
  assert.equal(getSessionTokenFromCookie('jamtara_session=tok-123'), 'tok-123');
  assert.equal(getSessionTokenFromCookie('jamtara_session='), '');
  assert.equal(getSessionTokenFromCookie(undefined), '');
  assert.equal(getSessionTokenFromCookie(`jamtara_session=${'x'.repeat(97)}`), '');
});

test('serializeSessionCookie memakai HttpOnly, SameSite=Lax, dan Secure sesuai mode', () => {
  const session = serializeSessionCookie('tok-123', { secure: false });
  assert.match(session, /^jamtara_session=tok-123; Path=\/; HttpOnly; SameSite=Lax$/);

  const remembered = serializeSessionCookie('tok-123', { remember: true, secure: true });
  assert.match(remembered, /HttpOnly/);
  assert.match(remembered, /SameSite=Lax/);
  assert.match(remembered, /Secure/);
  assert.match(remembered, /Max-Age=43200/);
});

test('serializeClearedSessionCookie menghapus cookie', () => {
  const cleared = serializeClearedSessionCookie({ secure: true });
  assert.match(cleared, /^jamtara_session=; Path=\/; HttpOnly; SameSite=Lax; Max-Age=0/);
  assert.match(cleared, /Secure/);
});
