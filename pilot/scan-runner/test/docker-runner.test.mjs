import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDockerRunArgs, ContainerPolicyError } from '../docker-runner.mjs';

test('buildDockerRunArgs impone endurecimiento de aislamiento por defecto', () => {
  const { args } = buildDockerRunArgs({
    image: 'ghcr.io/betterleaks/betterleaks:v2.0.3',
    snapshotPath: '/tmp/snap',
    outputPath: '/tmp/out',
    commandArgs: ['detect', '--source', '/workspace'],
  });

  assert.equal(args.includes('--rm'), true);
  assert.equal(args.includes('--read-only'), true);
  assert.equal(args.includes('--network=none'), true);
  assert.equal(args.includes('--cap-drop=ALL'), true);
  assert.equal(args.includes('--security-opt=no-new-privileges:true'), true);
  assert.equal(args.includes('65532:65532'), true);
  assert.equal(args.some((a) => a.endsWith(':/workspace:ro')), true);
});

test('buildDockerRunArgs rechaza etiqueta :latest y docker.sock', () => {
  assert.throws(
    () =>
      buildDockerRunArgs({
        image: 'semgrep/semgrep:latest',
        snapshotPath: '/tmp/snap',
        outputPath: '/tmp/out',
      }),
    (err) => err instanceof ContainerPolicyError && err.code === 'FLOATING_IMAGE_TAG'
  );

  assert.throws(
    () =>
      buildDockerRunArgs({
        image: 'anchore/syft:v1.18.1',
        snapshotPath: '/var/run/docker.sock',
        outputPath: '/tmp/out',
      }),
    (err) => err instanceof ContainerPolicyError && err.code === 'DOCKER_SOCKET_FORBIDDEN'
  );
});
