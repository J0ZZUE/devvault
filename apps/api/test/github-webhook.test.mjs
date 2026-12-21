import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import test from 'node:test';
import {
  createGitHubAppJwt,
  verifyGitHubWebhookSignature,
} from '../dist/integrations/github/github-crypto.util.js';

test('verifyGitHubWebhookSignature valida firmas HMAC-SHA256 y rechaza alteradas', () => {
  const secret = 'test_secret_123';
  const body = Buffer.from('{"action":"push"}', 'utf8');
  const validSig = `sha256=${crypto.createHmac('sha256', secret).update(body).digest('hex')}`;

  assert.equal(verifyGitHubWebhookSignature(body, validSig, secret), true);
  assert.equal(verifyGitHubWebhookSignature(body, `${validSig.slice(0, -1)}0`, secret), false);
  assert.equal(verifyGitHubWebhookSignature(body, 'sha1=invalid', secret), false);
  assert.equal(verifyGitHubWebhookSignature(body, undefined, secret), false);
});

test('createGitHubAppJwt genera un JWT RS256 verificable', () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();
  const token = createGitHubAppJwt('12345', pem, 1700000000);
  const parts = token.split('.');
  assert.equal(parts.length, 3);

  const ok = crypto.verify(
    'RSA-SHA256',
    Buffer.from(`${parts[0]}.${parts[1]}`),
    publicKey,
    Buffer.from(parts[2], 'base64url')
  );
  assert.equal(ok, true);
});
