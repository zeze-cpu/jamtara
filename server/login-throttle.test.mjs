import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoginGuard, createRateLimiter } from './login-throttle.mjs';

const MINUTE = 60 * 1000;

// Jam palsu agar tes tidak bergantung pada waktu nyata.
function createClock(start = 1_700_000_000_000) {
  let current = start;
  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}

// --- createRateLimiter -----------------------------------------------------

test('rate limiter: percobaan di bawah ambang diizinkan', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 3, now: clock.now });

  for (let i = 0; i < 2; i += 1) {
    assert.equal(limiter.check('ip:1.2.3.4').allowed, true);
    assert.deepEqual(limiter.recordFailure('ip:1.2.3.4'), { locked: false, retryAfterSeconds: 0 });
  }
  assert.equal(limiter.check('ip:1.2.3.4').allowed, true);
});

test('rate limiter: mengunci tepat saat ambang tercapai', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 3, lockoutMs: 5000, now: clock.now });

  limiter.recordFailure('ip:1.2.3.4');
  limiter.recordFailure('ip:1.2.3.4');
  assert.deepEqual(limiter.recordFailure('ip:1.2.3.4'), { locked: true, retryAfterSeconds: 5 });

  const gate = limiter.check('ip:1.2.3.4');
  assert.equal(gate.allowed, false);
  assert.equal(gate.retryAfterSeconds, 5);
});

test('rate limiter: sisa waktu kunci menyusut', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 1, lockoutMs: 60_000, now: clock.now });

  limiter.recordFailure('ip:1.2.3.4');
  clock.advance(20_000);
  assert.equal(limiter.check('ip:1.2.3.4').retryAfterSeconds, 40);
});

test('rate limiter: kunci habis setelah lockoutMs', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 2, lockoutMs: MINUTE, now: clock.now });

  limiter.recordFailure('ip:1.2.3.4');
  limiter.recordFailure('ip:1.2.3.4');
  assert.equal(limiter.check('ip:1.2.3.4').allowed, false);

  clock.advance(MINUTE - 1);
  assert.equal(limiter.check('ip:1.2.3.4').allowed, false);

  clock.advance(1);
  assert.equal(limiter.check('ip:1.2.3.4').allowed, true);

  // Jatah percobaan kembali penuh: satu kegagalan baru belum mengunci.
  assert.deepEqual(limiter.recordFailure('ip:1.2.3.4'), { locked: false, retryAfterSeconds: 0 });
});

test('rate limiter: kegagalan di luar jendela tidak diakumulasi', () => {
  const clock = createClock();
  const limiter = createRateLimiter({
    maxFailures: 3,
    windowMs: 10 * MINUTE,
    now: clock.now,
  });

  limiter.recordFailure('ip:1.2.3.4');
  limiter.recordFailure('ip:1.2.3.4');
  clock.advance(11 * MINUTE);

  assert.deepEqual(limiter.recordFailure('ip:1.2.3.4'), { locked: false, retryAfterSeconds: 0 });
  assert.equal(limiter.check('ip:1.2.3.4').allowed, true);
});

test('rate limiter: key berbeda dihitung terpisah', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 1, now: clock.now });

  limiter.recordFailure('ip:1.2.3.4');
  assert.equal(limiter.check('ip:1.2.3.4').allowed, false);
  assert.equal(limiter.check('ip:5.6.7.8').allowed, true);
});

test('rate limiter: reset menghapus hitungan', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 1, now: clock.now });

  limiter.recordFailure('ip:1.2.3.4');
  assert.equal(limiter.check('ip:1.2.3.4').allowed, false);

  limiter.reset('ip:1.2.3.4');
  assert.equal(limiter.check('ip:1.2.3.4').allowed, true);
  assert.equal(limiter.size(), 0);
});

test('rate limiter: jumlah key dibatasi maxKeys', () => {
  const clock = createClock();
  const limiter = createRateLimiter({ maxFailures: 5, maxKeys: 3, now: clock.now });

  for (const key of ['a', 'b', 'c', 'd', 'e', 'f']) limiter.recordFailure(key);
  assert.ok(limiter.size() <= 3, `size harus <= 3, dapat ${limiter.size()}`);
});

test('rate limiter: konfigurasi tidak valid ditolak', () => {
  assert.throws(() => createRateLimiter({ maxFailures: 0 }), TypeError);
  assert.throws(() => createRateLimiter({ maxFailures: 1.5 }), TypeError);
  assert.throws(() => createRateLimiter({ windowMs: 0 }), TypeError);
  assert.throws(() => createRateLimiter({ lockoutMs: -1 }), TypeError);
  assert.throws(() => createRateLimiter({ maxKeys: 0 }), TypeError);
});

// --- createLoginGuard ------------------------------------------------------

test('login guard: mengizinkan percobaan awal', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  const gate = guard.check('10.0.0.1', 'budi');
  assert.deepEqual(gate, { allowed: true, retryAfterSeconds: 0, message: '' });
});

test('login guard: akun terkunci setelah 5 kegagalan dengan pesan Indonesia', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 4; i += 1) guard.recordFailure('10.0.0.1', 'budi');
  assert.equal(guard.check('10.0.0.1', 'budi').allowed, true, '4 kegagalan belum mengunci');

  guard.recordFailure('10.0.0.1', 'budi');
  const gate = guard.check('10.0.0.1', 'budi');

  assert.equal(gate.allowed, false);
  assert.equal(gate.retryAfterSeconds, 300);
  assert.equal(gate.message, 'Terlalu banyak percobaan masuk. Coba lagi dalam 5 menit.');
});

test('login guard: username dinormalkan (huruf besar dan spasi)', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 5; i += 1) guard.recordFailure('10.0.0.1', '  BuDi  ');

  assert.equal(guard.check('10.0.0.9', 'budi').allowed, false);
  assert.equal(guard.check('10.0.0.9', 'BUDI').allowed, false);
  assert.equal(guard.check('10.0.0.9', 'siti').allowed, true);
});

test('login guard: penghitung IP dan akun berdiri sendiri', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  // Lima akun berbeda, masing-masing sekali gagal dari IP yang sama.
  for (const username of ['a', 'b', 'c', 'd', 'e']) {
    guard.recordFailure('10.0.0.1', username);
  }
  assert.equal(guard.check('10.0.0.1', 'f').allowed, true, 'IP belum menyentuh ambangnya');

  // Satu akun gagal lima kali: hanya akun itu yang terkunci.
  for (let i = 0; i < 5; i += 1) guard.recordFailure('10.0.0.2', 'target');
  assert.equal(guard.check('10.0.0.2', 'target').allowed, false);
  assert.equal(guard.check('10.0.0.2', 'lain').allowed, true);
  assert.equal(guard.check('10.0.0.3', 'target').allowed, false, 'kunci akun lintas IP');
});

test('login guard: kunci akun lepas setelah 5 menit', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 5; i += 1) guard.recordFailure('10.0.0.1', 'budi');
  assert.equal(guard.check('10.0.0.1', 'budi').allowed, false);

  clock.advance(5 * MINUTE);
  assert.equal(guard.check('10.0.0.1', 'budi').allowed, true);
});

test('login guard: IP yang dipetakan IPv6 dihitung sebagai satu alamat', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 5; i += 1) guard.recordFailure('::ffff:10.0.0.1', 'budi');
  assert.equal(guard.check('10.0.0.1', 'budi').allowed, false);
});

test('login guard: username kosong hanya menghitung IP', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 10; i += 1) guard.recordFailure('10.0.0.1', '   ');
  // Ambang IP default 30, jadi masih boleh; tidak ada key akun kosong.
  assert.equal(guard.check('10.0.0.1', '').allowed, true);
});

test('login guard: login berhasil menghapus hitungan IP dan akun', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 4; i += 1) guard.recordFailure('10.0.0.1', 'budi');
  guard.recordSuccess('10.0.0.1', 'budi');

  // Jatah kembali penuh: empat kegagalan baru belum mengunci.
  for (let i = 0; i < 4; i += 1) guard.recordFailure('10.0.0.1', 'budi');
  assert.equal(guard.check('10.0.0.1', 'budi').allowed, true);
});

test('login guard: ambang IP berlaku lintas username', () => {
  const clock = createClock();
  const guard = createLoginGuard({ maxIpFailures: 6, now: clock.now });

  for (let i = 0; i < 6; i += 1) guard.recordFailure('10.0.0.1', `user${i}`);

  assert.equal(guard.check('10.0.0.1', 'user99').allowed, false);
  assert.equal(guard.check('10.0.0.2', 'user99').allowed, true);
});

test('login guard: pesan menyesuaikan satuan detik dan menit', () => {
  const clock = createClock();
  const guard = createLoginGuard({ ipLockoutMs: 30_000, maxIpFailures: 1, now: clock.now });

  guard.recordFailure('10.0.0.1', 'budi');
  assert.equal(
    guard.check('10.0.0.1', 'budi').message,
    'Terlalu banyak percobaan masuk. Coba lagi dalam 30 detik.'
  );

  clock.advance(30_000);
  const minuteGuard = createLoginGuard({ ipLockoutMs: 2 * MINUTE, maxIpFailures: 1, now: clock.now });
  minuteGuard.recordFailure('10.0.0.5', 'budi');
  assert.equal(
    minuteGuard.check('10.0.0.5', 'budi').message,
    'Terlalu banyak percobaan masuk. Coba lagi dalam 2 menit.'
  );
});

test('login guard: alamat loopback tidak memicu kunci per-IP (mode dev)', () => {
  const clock = createClock();
  const guard = createLoginGuard({ maxIpFailures: 2, now: clock.now });

  // Vite mem-proxy semua request ke 127.0.0.1; mengunci IP ini akan
  // memblokir seluruh mesin saat pengembangan.
  for (let i = 0; i < 10; i += 1) guard.recordFailure('127.0.0.1', `user${i}`);
  assert.equal(guard.check('127.0.0.1', 'user-baru').allowed, true);
  assert.equal(guard.check('::1', 'user-baru').allowed, true);
  assert.equal(guard.check('::ffff:127.0.0.1', 'user-baru').allowed, true);

  // Batas per-akun tetap berlaku walau IP-nya loopback.
  for (let i = 0; i < 5; i += 1) guard.recordFailure('127.0.0.1', 'target');
  assert.equal(guard.check('127.0.0.1', 'target').allowed, false);
});

test('login guard: pengecualian loopback bisa dimatikan', () => {
  const clock = createClock();
  const guard = createLoginGuard({ maxIpFailures: 2, trustLoopback: false, now: clock.now });

  for (let i = 0; i < 2; i += 1) guard.recordFailure('127.0.0.1', `user${i}`);
  assert.equal(guard.check('127.0.0.1', 'user-baru').allowed, false);
});

test('login guard: pesan tidak membocorkan keberadaan akun', () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });

  for (let i = 0; i < 5; i += 1) guard.recordFailure('10.0.0.1', 'tidak-ada');
  const gate = guard.check('10.0.0.1', 'tidak-ada');

  assert.match(gate.message, /^Terlalu banyak percobaan masuk\./);
  assert.doesNotMatch(gate.message, /tidak-ada|username|akun/i);
});
