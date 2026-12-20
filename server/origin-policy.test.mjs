import assert from 'node:assert/strict';
import test from 'node:test';
import { createOriginPolicy } from './origin-policy.mjs';

const request = (host, headers = {}) => ({
  protocol: 'http',
  get: (name) => headers[name.toLowerCase()] ?? (name.toLowerCase() === 'host' ? host : undefined),
});

test('origin policy allows requests without Origin and configured origins', () => {
  const policy = createOriginPolicy({ allowedOrigins: ['https://office.example.com'] });
  assert.equal(policy.isAllowed(undefined, request('localhost:4000')), true);
  assert.equal(policy.isAllowed('https://office.example.com', request('localhost:4000')), true);
});

test('origin policy matches same-origin requests even behind a proxy Host rewrite', () => {
  const policy = createOriginPolicy();
  const proxied = request('localhost:4000', { 'x-forwarded-host': 'office.example.com', 'x-forwarded-proto': 'https' });
  assert.equal(policy.requestOrigin(proxied), 'https://office.example.com');
  assert.equal(policy.isAllowed('https://office.example.com', proxied), true);
  assert.equal(policy.isAllowed('https://evil.example.com', proxied), false);
});

test('origin policy allows loopback Vite origins only in development', () => {
  const dev = createOriginPolicy({ development: true });
  const prod = createOriginPolicy({ development: false });
  // Vite mengganti Host menjadi alamat API; browser tetap mengirim Origin :5173.
  const proxiedFromVite = request('localhost:4000');
  assert.equal(dev.isAllowed('http://localhost:5173', proxiedFromVite), true);
  assert.equal(dev.isAllowed('http://127.0.0.1:5173', proxiedFromVite), true);
  assert.equal(prod.isAllowed('http://localhost:5173', proxiedFromVite), false);
  assert.equal(dev.isAllowed('https://terserah.example.com', proxiedFromVite), false);
  assert.equal(dev.isAllowed('bukan-url', proxiedFromVite), false);
});
