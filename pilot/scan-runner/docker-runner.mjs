import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import path from 'node:path';

export class ContainerPolicyError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ContainerPolicyError';
    this.code = code;
  }
}

export function assertSafeImageRef(image) {
  if (typeof image !== 'string' || !image.trim()) {
    throw new ContainerPolicyError('INVALID_IMAGE', 'La referencia de imagen no puede estar vacía.');
  }
  const trimmed = image.trim();
  if (trimmed.endsWith(':latest')) {
    throw new ContainerPolicyError(
      'FLOATING_IMAGE_TAG',
      `No se permite la etiqueta flotante ":latest": ${trimmed}`
    );
  }
  if (!trimmed.includes('@sha256:') && !/:[^/]+$/.test(trimmed)) {
    throw new ContainerPolicyError(
      'UNPINNED_IMAGE',
      `La imagen debe fijar versión o digest (@sha256:...): ${trimmed}`
    );
  }
}

export function buildDockerRunArgs({
  image,
  snapshotPath,
  outputPath,
  commandArgs = [],
  network = 'none',
  memory = '512m',
  memorySwap = null,
  cpus = '1.0',
  pidsLimit = 128,
  user = '65532:65532',
  tmpfsSize = '64m',
  env = {},
  extraReadOnlyMounts = [],
  containerName = `devvault-scan-${crypto.randomBytes(6).toString('hex')}`,
}) {
  assertSafeImageRef(image);

  if (snapshotPath.includes('docker.sock') || outputPath.includes('docker.sock')) {
    throw new ContainerPolicyError('DOCKER_SOCKET_FORBIDDEN', 'Prohibido montar docker.sock en el Scan Runner.');
  }

  const args = [
    'run',
    '--rm',
    '--name',
    containerName,
    '--read-only',
    `--network=${network}`,
    '--cap-drop=ALL',
    '--security-opt=no-new-privileges:true',
    '--user',
    user,
    '--memory',
    memory,
    ...(memorySwap ? ['--memory-swap', memorySwap] : []),
    '--cpus',
    String(cpus),
    '--pids-limit',
    String(pidsLimit),
    '--tmpfs',
    `/tmp:rw,noexec,nosuid,size=${tmpfsSize}`,
    '-v',
    `${path.resolve(snapshotPath)}:/workspace:ro`,
    '-v',
    `${path.resolve(outputPath)}:/out:rw`,
  ];

  for (const [key, value] of Object.entries(env)) {
    args.push('-e', `${key}=${value}`);
  }

  for (const mount of extraReadOnlyMounts) {
    if (mount.hostPath.includes('docker.sock')) {
      throw new ContainerPolicyError('DOCKER_SOCKET_FORBIDDEN', 'Prohibido montar docker.sock.');
    }
    args.push('-v', `${path.resolve(mount.hostPath)}:${mount.containerPath}:ro`);
  }

  args.push(image, ...commandArgs);
  return { containerName, args };
}

export function checkDockerAvailable() {
  const res = spawnSync('docker', ['info', '--format', '{{.ServerVersion}}'], {
    encoding: 'utf8',
    timeout: 5000,
  });

  if (res.status === 0 && res.stdout.trim()) {
    return { available: true, serverVersion: res.stdout.trim(), reason: null };
  }

  return {
    available: false,
    serverVersion: null,
    reason: (res.stderr || res.stdout || res.error?.message || 'Docker daemon no disponible').trim(),
  };
}

export function runIsolatedContainer(options, { timeoutMs = 120_000 } = {}) {
  const { containerName, args } = buildDockerRunArgs(options);

  return new Promise((resolve, reject) => {
    const child = spawn('docker', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      spawnSync('docker', ['rm', '-f', containerName], { stdio: 'ignore' });
      child.kill('SIGKILL');
      reject(new Error(`Timeout (${timeoutMs} ms) ejecutando contenedor ${containerName}.`));
    }, timeoutMs);

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString('utf8');
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });
    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(err);
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ containerName, exitCode: code, stdout, stderr });
    });
  });
}
