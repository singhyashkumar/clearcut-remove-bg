import test from 'node:test';
import assert from 'node:assert/strict';
import { buildAdSenseCsp, createCspNonce } from '../worker/ads-security.ts';

test('CSP nonce is cryptographically random Base64 and unique between responses', () => {
  const first = createCspNonce();
  const second = createCspNonce();
  assert.match(first, /^[A-Za-z0-9+/]+={0,2}$/);
  assert.equal(first.length, 24, '18 random bytes encode to 24 Base64 characters');
  assert.notEqual(first, second, 'each HTML response must receive a fresh nonce');
});

test('AdSense CSP uses the documented strict nonce policy', () => {
  const nonce = createCspNonce();
  const policy = buildAdSenseCsp(nonce);
  assert.ok(policy.includes(`script-src 'nonce-${nonce}'`));
  assert.ok(policy.includes("'strict-dynamic'"));
  assert.ok(policy.includes("'unsafe-inline'"));
  assert.ok(policy.includes("'unsafe-eval'"));
  assert.ok(policy.includes("object-src 'none'"));
  assert.ok(policy.includes("base-uri 'none'"));
  assert.ok(policy.includes("frame-ancestors 'none'"));
  assert.ok(policy.includes("img-src 'self' blob: data: https:"));
  assert.ok(policy.includes("frame-src 'self' https:"));
});

test('CSP construction rejects malformed nonces', () => {
  assert.throws(() => buildAdSenseCsp('not a nonce'), /Base64/);
});
