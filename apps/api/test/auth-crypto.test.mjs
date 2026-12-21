import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hashPassword,
  hashSessionToken,
  parseCookies,
  verifyPassword,
} from '../dist/auth/crypto.util.js';

test('hashPassword y verifyPassword usan scrypt con sal aleatoria', () => {
  const h1 = hashPassword('SuperSecurePass123!');
  const h2 = hashPassword('SuperSecurePass123!');
  assert.notEqual(h1, h2);
  assert.equal(verifyPassword('SuperSecurePass123!', h1), true);
  assert.equal(verifyPassword('WrongPassword', h1), false);
});

test('hashSessionToken produce SHA-256 determinista', () => {
  assert.equal(hashSessionToken('abc'), hashSessionToken('abc'));
  assert.notEqual(hashSessionToken('abc'), hashSessionToken('def'));
  assert.equal(hashSessionToken('abc').length, 64);
});

test('parseCookies extrae dv_session correctamente', () => {
  const cookies = parseCookies('foo=bar; dv_session=token_123; theme=dark');
  assert.equal(cookies.dv_session, 'token_123');
  assert.equal(cookies.theme, 'dark');
});
