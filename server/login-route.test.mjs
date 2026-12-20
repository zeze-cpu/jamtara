import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createLoginHandler } from './login-route.mjs';
import { createLoginGuard } from './login-throttle.mjs';

const MINUTE = 60 * 1000;

function createClock(start = 1_700_000_000_000) {
  let current = start;
  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}

// Tiruan minimal objek response Express.
function createResponse() {
  const res = {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) {
      this.headers[String(name).toLowerCase()] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

const SESSION = {
  token: 'tok-123',
  user: { id: 7, username: 'budi', role: 'PENGACARA' },
};

// authenticate tiruan: hanya menerima password 'benar' untuk username 'budi'.
function createAuthenticate({ calls = [] } = {}) {
  const authenticate = async (username, password) => {
    calls.push({ username, password });
    const normalized = String(username || '').trim().toLowerCase();
    if (normalized === 'budi' && password === 'benar') return SESSION;
    return null;
  };
  authenticate.calls = calls;
  return authenticate;
}

function setup({ clock = createClock(), authenticate = createAuthenticate(), guardOptions = {} } = {}) {
  const guard = createLoginGuard({ now: clock.now, ...guardOptions });
  const handler = createLoginHandler({ guard, authenticate });
  return { clock, guard, handler, authenticate };
}

async function call(handler, { ip = '10.0.0.1', username = 'budi', password = 'salah' } = {}) {
  const req = { ip, body: { username, password } };
  const res = createResponse();
  let forwarded = null;
  await handler(req, res, (err) => {
    forwarded = err;
  });
  return { res, forwarded };
}

test('login handler: kredensial benar mengembalikan 200 beserta sesi', async () => {
  const { handler } = setup();
  const { res, forwarded } = await call(handler, { password: 'benar' });

  assert.equal(forwarded, null);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, SESSION);
  assert.equal(res.headers['retry-after'], undefined);
});

test('login handler: kredensial salah mengembalikan 401 tanpa header Retry-After', async () => {
  const { handler } = setup();
  const { res } = await call(handler, { password: 'salah' });

  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error, 'Username atau password salah. Silakan periksa kembali.');
  assert.equal(res.headers['retry-after'], undefined);
});

test('login handler: 429 pada kegagalan yang memicu kunci, dengan Retry-After', async () => {
  const { handler } = setup();

  for (let i = 0; i < 4; i += 1) {
    const { res } = await call(handler, { password: 'salah' });
    assert.equal(res.statusCode, 401, `percobaan ke-${i + 1} seharusnya 401`);
  }

  const { res } = await call(handler, { password: 'salah' });
  assert.equal(res.statusCode, 429);
  assert.equal(res.headers['retry-after'], '300');
  assert.equal(res.body.error, 'Terlalu banyak percobaan masuk. Coba lagi dalam 5 menit.');
});

test('login handler: akun terkunci tidak lagi memanggil authenticate', async () => {
  const authenticate = createAuthenticate();
  const { handler } = setup({ authenticate });

  for (let i = 0; i < 5; i += 1) await call(handler, { password: 'salah' });
  const callsAfterLock = authenticate.calls.length;

  const { res } = await call(handler, { password: 'benar' });
  assert.equal(res.statusCode, 429);
  assert.equal(
    authenticate.calls.length,
    callsAfterLock,
    'password tidak boleh diverifikasi saat akun masih terkunci'
  );
});

test('login handler: kunci lepas dan login benar diterima lagi', async () => {
  const { handler, clock } = setup();

  for (let i = 0; i < 5; i += 1) await call(handler, { password: 'salah' });
  assert.equal((await call(handler, { password: 'benar' })).res.statusCode, 429);

  clock.advance(5 * MINUTE);
  const { res } = await call(handler, { password: 'benar' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, SESSION);
});

test('login handler: login berhasil mereset hitungan kegagalan sebelumnya', async () => {
  const { handler } = setup();

  for (let i = 0; i < 4; i += 1) await call(handler, { password: 'salah' });
  assert.equal((await call(handler, { password: 'benar' })).res.statusCode, 200);

  // Empat kegagalan baru tidak boleh langsung mengunci.
  for (let i = 0; i < 4; i += 1) {
    const { res } = await call(handler, { password: 'salah' });
    assert.equal(res.statusCode, 401);
  }
});

test('login handler: body kosong dianggap kredensial salah, bukan error', async () => {
  const authenticate = async () => null;
  const guard = createLoginGuard();
  const handler = createLoginHandler({ guard, authenticate });

  const req = { ip: '10.0.0.1', body: undefined };
  const res = createResponse();
  await handler(req, res, (err) => assert.fail(`next() tidak diharapkan: ${err}`));

  assert.equal(res.statusCode, 401);
});

test('login handler: galat dari authenticate diteruskan ke next', async () => {
  const boom = new Error('database mati');
  const guard = createLoginGuard();
  const handler = createLoginHandler({
    guard,
    authenticate: async () => {
      throw boom;
    },
  });

  const req = { ip: '10.0.0.1', body: { username: 'budi', password: 'apa saja' } };
  const res = createResponse();
  let forwarded = null;
  await handler(req, res, (err) => {
    forwarded = err;
  });

  assert.equal(forwarded, boom);
  assert.equal(res.statusCode, 200, 'res tidak boleh ditulis saat galat diteruskan');
});

test('login handler: kegagalan database tidak menghitung percobaan gagal', async () => {
  const clock = createClock();
  const guard = createLoginGuard({ now: clock.now });
  const handler = createLoginHandler({
    guard,
    authenticate: async () => {
      throw new Error('database mati');
    },
  });

  for (let i = 0; i < 10; i += 1) {
    const req = { ip: '10.0.0.1', body: { username: 'budi', password: 'x' } };
    await handler(req, createResponse(), () => {});
  }

  assert.equal(guard.check('10.0.0.1', 'budi').allowed, true);
});

test('login handler: kegagalan dari banyak IP mengunci akun, bukan seluruh kantor', async () => {
  const { handler } = setup();

  for (let i = 0; i < 5; i += 1) {
    await call(handler, { ip: `10.0.1.${i}`, password: 'salah' });
  }

  const locked = await call(handler, { ip: '10.0.1.200', password: 'benar' });
  assert.equal(locked.res.statusCode, 429, 'akun terkunci walau IP baru');

  const otherUser = await call(handler, { ip: '10.0.1.200', username: 'siti', password: 'salah' });
  assert.equal(otherUser.res.statusCode, 401, 'akun lain tetap bisa mencoba');
});

test('login handler: onSuccess dapat memasang cookie dan menyembunyikan token', async () => {
  const guard = createLoginGuard();
  let receivedResult = null;
  const handler = createLoginHandler({
    guard,
    authenticate: async () => SESSION,
    onSuccess(req, res, result) {
      receivedResult = result;
      res.setHeader('Set-Cookie', 'jamtara_session=tok-123; HttpOnly; SameSite=Lax');
      return { user: result.user };
    },
  });

  const req = { ip: '10.0.0.1', body: { username: 'budi', password: 'benar', remember: true } };
  const res = createResponse();
  await handler(req, res, (err) => assert.fail(`next() tidak diharapkan: ${err}`));

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { user: SESSION.user });
  assert.equal(Object.hasOwn(res.body || {}, 'token'), false);
  assert.match(res.headers['set-cookie'], /HttpOnly/);
  assert.deepEqual(receivedResult, SESSION);
});

// Uji lewat HTTP sungguhan untuk memastikan header dan body yang diterima klien
// memang seperti yang dibaca api.ts (res.status 429 + data.error).
test('login handler: lewat Express, klien menerima 429 + Retry-After + pesan', async () => {
  const app = express();
  app.use(express.json());
  app.post(
    '/api/auth/login',
    createLoginHandler({
      guard: createLoginGuard(),
      authenticate: async (username, password) =>
        username === 'budi' && password === 'benar' ? SESSION : null,
    })
  );

  const server = app.listen(0);
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/auth/login`;
    const post = (body) =>
      fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

    const ok = await post({ username: 'budi', password: 'benar' });
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), SESSION);

    let last;
    for (let i = 0; i < 5; i += 1) {
      last = await post({ username: 'budi', password: 'salah' });
    }
    assert.equal(last.status, 429);
    assert.equal(last.headers.get('retry-after'), '300');
    assert.deepEqual(await last.json(), {
      error: 'Terlalu banyak percobaan masuk. Coba lagi dalam 5 menit.',
    });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

