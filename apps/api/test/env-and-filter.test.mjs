import assert from 'node:assert/strict';
import test from 'node:test';
import { buildProblemDetails } from '../dist/common/filters/problem-details.filter.js';
import { validateEnv } from '../dist/config/env.js';

test('validateEnv acepta configuración mínima válida', () => {
  const env = validateEnv({
    DATABASE_URL: 'postgresql://devvault:pass@localhost:5432/devvault',
    REDIS_URL: 'redis://localhost:6379',
  });
  assert.equal(env.PORT, 3001);
  assert.equal(env.NODE_ENV, 'development');
});

test('validateEnv falla rápido cuando falta DATABASE_URL', () => {
  assert.throws(() => validateEnv({ REDIS_URL: 'redis://localhost:6379' }), /DATABASE_URL/);
});

test('buildProblemDetails devuelve contrato uniforme RFC', () => {
  const problem = buildProblemDetails(400, 'INVALID_PROFILE', 'Bad Request', 'Perfil inválido', 'trace-1');
  assert.equal(problem.status, 400);
  assert.equal(problem.code, 'INVALID_PROFILE');
  assert.equal(problem.traceId, 'trace-1');
});
