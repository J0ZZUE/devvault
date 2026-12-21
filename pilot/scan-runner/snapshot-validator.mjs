import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SNAPSHOT_LIMITS = {
  maxFileSizeBytes: 5 * 1024 * 1024, // 5 MiB
  maxTotalBytes: 50 * 1024 * 1024, // 50 MiB
  maxFileCount: 5000,
  maxInflationRatio: 100,
  maxUncompressedBytes: 50 * 1024 * 1024, // 50 MiB
  allowSymlinks: false,
};

export class SnapshotValidationError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = 'SnapshotValidationError';
    this.code = code;
    this.details = details;
  }
}

export function isPathInsideRoot(rootDir, targetPath) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(targetPath);
  const relative = path.relative(resolvedRoot, resolvedTarget);
  return relative === '' || (!relative.startsWith('..') && !path.isAbsolute(relative));
}

export function validateArchiveInflation(compressedBytes, uncompressedBytes, limits = {}) {
  const maxInflationRatio = limits.maxInflationRatio ?? DEFAULT_SNAPSHOT_LIMITS.maxInflationRatio;
  const maxUncompressedBytes =
    limits.maxUncompressedBytes ?? DEFAULT_SNAPSHOT_LIMITS.maxUncompressedBytes;

  if (compressedBytes < 0 || uncompressedBytes < 0) {
    throw new SnapshotValidationError('INVALID_ARCHIVE_SIZE', 'Los tamaños del archivo no pueden ser negativos.');
  }

  if (uncompressedBytes > maxUncompressedBytes) {
    throw new SnapshotValidationError(
      'ARCHIVE_SIZE_LIMIT_EXCEEDED',
      `El tamaño descomprimido (${uncompressedBytes} bytes) excede el límite (${maxUncompressedBytes} bytes).`,
      { uncompressedBytes, maxUncompressedBytes }
    );
  }

  if (compressedBytes === 0 && uncompressedBytes > 0) {
    throw new SnapshotValidationError('ARCHIVE_BOMB_DETECTED', 'Archivo comprimido de 0 bytes con salida no vacía.');
  }

  const ratio = compressedBytes === 0 ? 0 : uncompressedBytes / compressedBytes;
  if (ratio > maxInflationRatio) {
    throw new SnapshotValidationError(
      'ARCHIVE_BOMB_DETECTED',
      `Ratio de descompresión excesivo (${ratio.toFixed(1)}x > ${maxInflationRatio}x).`,
      { compressedBytes, uncompressedBytes, ratio, maxInflationRatio }
    );
  }

  return { ok: true, ratio };
}

export function validateSnapshotDirectory(rootDir, customLimits = {}, fsImpl = fs) {
  const limits = { ...DEFAULT_SNAPSHOT_LIMITS, ...customLimits };
  const resolvedRoot = fsImpl.realpathSync(path.resolve(rootDir));

  let fileCount = 0;
  let totalBytes = 0;
  const files = [];

  function walk(currentDir) {
    const entries = fsImpl.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const entryPath = path.join(currentDir, entry.name);

      if (!isPathInsideRoot(resolvedRoot, entryPath)) {
        throw new SnapshotValidationError(
          'PATH_TRAVERSAL_DETECTED',
          `Ruta fuera del directorio snapshot: ${entryPath}`,
          { entryPath }
        );
      }

      const lstat = fsImpl.lstatSync(entryPath);

      if (lstat.isSymbolicLink()) {
        if (!limits.allowSymlinks) {
          throw new SnapshotValidationError(
            'SYMLINK_FORBIDDEN',
            `Symlink no permitido en snapshot: ${path.relative(resolvedRoot, entryPath)}`,
            { entryPath }
          );
        }

        const realTarget = fsImpl.realpathSync(entryPath);
        if (!isPathInsideRoot(resolvedRoot, realTarget)) {
          throw new SnapshotValidationError(
            'SYMLINK_ESCAPE_DETECTED',
            `Symlink apunta fuera del snapshot: ${path.relative(resolvedRoot, entryPath)}`,
            { entryPath, realTarget }
          );
        }
        continue;
      }

      if (lstat.isDirectory()) {
        walk(entryPath);
        continue;
      }

      if (lstat.isFile()) {
        fileCount += 1;
        if (fileCount > limits.maxFileCount) {
          throw new SnapshotValidationError(
            'FILE_COUNT_LIMIT_EXCEEDED',
            `El snapshot excede el máximo de archivos (${limits.maxFileCount}).`,
            { fileCount, maxFileCount: limits.maxFileCount }
          );
        }

        if (lstat.size > limits.maxFileSizeBytes) {
          throw new SnapshotValidationError(
            'FILE_SIZE_LIMIT_EXCEEDED',
            `Archivo excede el límite de tamaño (${lstat.size} > ${limits.maxFileSizeBytes}): ${path.relative(resolvedRoot, entryPath)}`,
            { entryPath, size: lstat.size, maxFileSizeBytes: limits.maxFileSizeBytes }
          );
        }

        totalBytes += lstat.size;
        if (totalBytes > limits.maxTotalBytes) {
          throw new SnapshotValidationError(
            'TOTAL_SIZE_LIMIT_EXCEEDED',
            `Tamaño total del snapshot excede el límite (${totalBytes} > ${limits.maxTotalBytes}).`,
            { totalBytes, maxTotalBytes: limits.maxTotalBytes }
          );
        }

        files.push({
          relativePath: path.relative(resolvedRoot, entryPath).replaceAll('\\', '/'),
          size: lstat.size,
        });
      }
    }
  }

  walk(resolvedRoot);

  return {
    ok: true,
    rootDir: resolvedRoot,
    fileCount,
    totalBytes,
    files,
  };
}
