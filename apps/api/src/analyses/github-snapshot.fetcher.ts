import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { Injectable } from '@nestjs/common';
import { GitHubAppAdapter } from '../integrations/github/github-app.adapter.js';

export interface SnapshotLimits {
  maxCompressedBytes: number;
  maxUncompressedBytes: number;
  maxInflationRatio: number;
  maxFileSizeBytes: number;
  maxFileCount: number;
  maxTotalBytes: number;
  skipSymlinks?: boolean;
}

export const DEFAULT_GITHUB_SNAPSHOT_LIMITS: SnapshotLimits = {
  maxCompressedBytes: 50 * 1024 * 1024,
  maxUncompressedBytes: 100 * 1024 * 1024,
  maxInflationRatio: 100,
  maxFileSizeBytes: 5 * 1024 * 1024,
  maxFileCount: 5000,
  maxTotalBytes: 50 * 1024 * 1024,
};

export function assertValidRepoRef(fullName: string, branch: string) {
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(fullName) || fullName.includes('..')) {
    throw new Error(`Nombre de repositorio inválido: ${fullName}`);
  }
  if (!/^[A-Za-z0-9_./-]+$/.test(branch) || branch.includes('..')) {
    throw new Error(`Nombre de rama inválido: ${branch}`);
  }
}

function readTarString(buf: Buffer, start: number, length: number): string {
  const slice = buf.subarray(start, start + length);
  const zeroIdx = slice.indexOf(0);
  return slice.subarray(0, zeroIdx === -1 ? slice.length : zeroIdx).toString('utf8').trim();
}

export function extractTarBufferSafely(
  tarBuffer: Buffer,
  destDir: string,
  customLimits: Partial<SnapshotLimits> = {}
): { fileCount: number; totalBytes: number; skippedSymlinks: string[] } {
  const limits = { ...DEFAULT_GITHUB_SNAPSHOT_LIMITS, ...customLimits };
  const resolvedDest = path.resolve(destDir);
  fs.mkdirSync(resolvedDest, { recursive: true });

  let offset = 0;
  let fileCount = 0;
  let totalBytes = 0;
  const skippedSymlinks: string[] = [];

  while (offset + 512 <= tarBuffer.length) {
    const header = tarBuffer.subarray(offset, offset + 512);
    offset += 512;

    if (header.every((b) => b === 0)) {
      break;
    }

    const name = readTarString(header, 0, 100);
    const sizeRaw = readTarString(header, 124, 12);
    const typeflag = String.fromCharCode(header[156] || 0);
    const prefix = readTarString(header, 345, 155);
    const fileSize = sizeRaw ? parseInt(sizeRaw, 8) : 0;

    if (!Number.isFinite(fileSize) || fileSize < 0) {
      throw new Error(`Tamaño de archivo inválido en tar para "${name}"`);
    }

    const dataStart = offset;
    const dataEnd = dataStart + fileSize;
    const paddedSize = Math.ceil(fileSize / 512) * 512;
    offset += paddedSize;

    // Ignorar encabezados extendidos PAX de GitHub
    if (typeflag === 'x' || typeflag === 'g') {
      continue;
    }

    // ISO-06: bloquear symlinks y hardlinks (o registrar y omitir si skipSymlinks=true)
    if (typeflag === '1' || typeflag === '2') {
      if (limits.skipSymlinks) {
        skippedSymlinks.push(name);
        continue;
      }
      throw new Error(`Symlink/hardlink bloqueado por política de seguridad: ${name}`);
    }

    // Solo procesar archivos regulares ('0' o '\0')
    if (typeflag !== '0' && typeflag !== '\0') {
      continue;
    }

    const rawPath = prefix ? `${prefix}/${name}` : name;
    const normalizedPosix = rawPath.replaceAll('\\', '/');
    const segments = normalizedPosix.split('/').filter(Boolean);

    if (segments.some((s) => s === '..')) {
      throw new Error(`Path traversal detectado en tar: ${rawPath}`);
    }

    // Quitar prefijo raíz que GitHub agrega (owner-repo-sha/)
    const relativeSegments = segments.length > 1 ? segments.slice(1) : segments;
    if (relativeSegments.length === 0) continue;

    const targetPath = path.resolve(resolvedDest, ...relativeSegments);
    const rel = path.relative(resolvedDest, targetPath);
    if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error(`Ruta fuera del snapshot destino: ${rawPath}`);
    }

    fileCount += 1;
    if (fileCount > limits.maxFileCount) {
      throw new Error(`El repositorio excede el máximo de archivos permitidos (${limits.maxFileCount}).`);
    }
    if (fileSize > limits.maxFileSizeBytes) {
      throw new Error(
        `Archivo demasiado grande (${fileSize} > ${limits.maxFileSizeBytes}): ${relativeSegments.join('/')}`
      );
    }
    totalBytes += fileSize;
    if (totalBytes > limits.maxTotalBytes) {
      throw new Error(`Tamaño total extraído excede el límite (${limits.maxTotalBytes} bytes).`);
    }

    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    fs.writeFileSync(targetPath, tarBuffer.subarray(dataStart, dataEnd));
  }

  return { fileCount, totalBytes, skippedSymlinks };
}

@Injectable()
export class GitHubSnapshotFetcher {
  constructor(private readonly githubApp: GitHubAppAdapter) {}

  async fetchSnapshot(input: {
    fullName: string;
    branch: string;
    isPrivate: boolean;
    externalInstallationId?: string | null;
  }): Promise<{ snapshotDir: string; fileCount: number; totalBytes: number; cleanup: () => void }> {
    assertValidRepoRef(input.fullName, input.branch);

    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DevVault-Scanner/1.0',
      'X-GitHub-Api-Version': '2022-11-28',
    };

    if (input.externalInstallationId && this.githubApp.isConfigured()) {
      const token = await this.githubApp.getInstallationToken(input.externalInstallationId);
      headers.Authorization = `Bearer ${token}`;
    } else if (input.isPrivate) {
      throw new Error(
        'Este repositorio es privado. Configura GITHUB_APP_ID y GITHUB_APP_PRIVATE_KEY_BASE64 y vincula una instalación activa.'
      );
    }

    const url = `https://api.github.com/repos/${input.fullName}/tarball/${encodeURIComponent(input.branch)}`;
    const res = await fetch(url, { headers, redirect: 'follow' });

    if (!res.ok) {
      if (res.status === 403 || res.status === 429) {
        throw new Error(
          `Límite de API de GitHub alcanzado (HTTP ${res.status}). Configura la GitHub App para aumentar el límite.`
        );
      }
      throw new Error(`No se pudo descargar el snapshot de GitHub (HTTP ${res.status}) para ${input.fullName}@${input.branch}.`);
    }

    const arrayBuf = await res.arrayBuffer();
    const compressed = Buffer.from(arrayBuf);
    if (compressed.length > DEFAULT_GITHUB_SNAPSHOT_LIMITS.maxCompressedBytes) {
      throw new Error('El tarball descargado excede el límite máximo comprimido (50 MiB).');
    }

    const tarBuffer = zlib.gunzipSync(compressed, {
      maxOutputLength: DEFAULT_GITHUB_SNAPSHOT_LIMITS.maxUncompressedBytes,
    });

    const ratio = compressed.length === 0 ? 0 : tarBuffer.length / compressed.length;
    if (ratio > DEFAULT_GITHUB_SNAPSHOT_LIMITS.maxInflationRatio) {
      throw new Error(`Ratio de descompresión excesivo (${ratio.toFixed(1)}x).`);
    }

    const snapshotDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dv-gh-snap-'));
    try {
      const { fileCount, totalBytes } = extractTarBufferSafely(tarBuffer, snapshotDir);
      return {
        snapshotDir,
        fileCount,
        totalBytes,
        cleanup: () => fs.rmSync(snapshotDir, { recursive: true, force: true }),
      };
    } catch (err) {
      fs.rmSync(snapshotDir, { recursive: true, force: true });
      throw err;
    }
  }
}
