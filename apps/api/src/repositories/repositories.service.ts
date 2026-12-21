import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GitProvider, SyncJobStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { GitHubAppAdapter } from '../integrations/github/github-app.adapter.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class RepositoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly githubApp: GitHubAppAdapter
  ) {}

  async list(workspaceId: string) {
    return this.prisma.repository.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
      include: {
        branches: { orderBy: [{ isDefault: 'desc' }, { name: 'asc' }] },
        syncJobs: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  async getById(workspaceId: string, repositoryId: string) {
    const repo = await this.prisma.repository.findFirst({
      where: { id: repositoryId, workspaceId },
      include: {
        branches: { orderBy: [{ isDefault: 'desc' }, { name: 'asc' }] },
        syncJobs: { orderBy: { createdAt: 'desc' }, take: 10 },
        installation: true,
      },
    });
    if (!repo) {
      throw new NotFoundException('Repositorio no encontrado en este workspace.');
    }
    return repo;
  }

  async importRepository(
    workspaceId: string,
    actorUserId: string,
    input: {
      fullName: string;
      externalId?: string;
      defaultBranch?: string;
      isPrivate?: boolean;
      installationId?: string;
      description?: string;
    }
  ) {
    let externalId = input.externalId;
    let fullName = input.fullName;
    let defaultBranch = input.defaultBranch ?? 'main';
    let isPrivate = input.isPrivate ?? false;
    let description = input.description ?? null;

    if (!externalId) {
      const ghRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(fullName).replace('%2F', '/')}`, {
        headers: {
          Accept: 'application/vnd.github+json',
          'User-Agent': 'DevVault-Scanner/1.0',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      });
      if (!ghRes.ok) {
        throw new NotFoundException(
          `No se pudo obtener metadatos de GitHub para "${fullName}" (HTTP ${ghRes.status}). Verifica el nombre o ingresa el ID manualmente.`
        );
      }
      const meta = (await ghRes.json()) as {
        id: number;
        full_name: string;
        default_branch: string;
        private: boolean;
        description: string | null;
      };
      externalId = String(meta.id);
      fullName = meta.full_name;
      defaultBranch = input.defaultBranch ?? meta.default_branch;
      isPrivate = meta.private;
      description = meta.description;
    }

    const existing = await this.prisma.repository.findUnique({
      where: {
        workspaceId_provider_externalId: {
          workspaceId,
          provider: GitProvider.GITHUB,
          externalId,
        },
      },
    });
    if (existing) {
      throw new ConflictException('Ese repositorio ya fue importado en este workspace.');
    }

    const repo = await this.prisma.repository.create({
      data: {
        workspaceId,
        installationId: input.installationId ?? null,
        provider: GitProvider.GITHUB,
        externalId,
        fullName,
        defaultBranch,
        isPrivate,
        description,
        branches: {
          create: {
            name: defaultBranch,
            isDefault: true,
          },
        },
      },
      include: { branches: true },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'repository.imported',
      resourceType: 'repository',
      resourceId: repo.id,
      metadata: { fullName: repo.fullName, externalId: repo.externalId },
    });

    return repo;
  }

  async syncRepository(workspaceId: string, repositoryId: string) {
    const repo = await this.prisma.repository.findFirst({
      where: { id: repositoryId, workspaceId },
      include: { installation: true },
    });
    if (!repo) {
      throw new NotFoundException('Repositorio no encontrado en este workspace.');
    }

    const job = await this.prisma.syncJob.create({
      data: {
        repositoryId: repo.id,
        trigger: 'manual',
        status: SyncJobStatus.RUNNING,
        startedAt: new Date(),
      },
    });

    if ((!this.githubApp.isConfigured() || !repo.installation) && repo.isPrivate) {
      return this.prisma.syncJob.update({
        where: { id: job.id },
        data: {
          status: SyncJobStatus.FAILED,
          finishedAt: new Date(),
          errorMessage: 'GitHub App credentials not configured or repository has no active installation.',
        },
      });
    }

    try {
      let meta: {
        full_name: string;
        default_branch: string;
        private: boolean;
        description: string | null;
      };
      if (this.githubApp.isConfigured() && repo.installation) {
        meta = await this.githubApp.fetchRepositoryMetadata(
          repo.installation.externalInstallationId,
          repo.fullName
        );
      } else {
        const res = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(repo.fullName).replace('%2F', '/')}`,
          {
            headers: {
              Accept: 'application/vnd.github+json',
              'User-Agent': 'DevVault-Scanner/1.0',
              'X-GitHub-Api-Version': '2022-11-28',
            },
          }
        );
        if (!res.ok) {
          throw new Error(`GitHub API HTTP ${res.status}`);
        }
        meta = (await res.json()) as typeof meta;
      }
      await this.prisma.repository.update({
        where: { id: repo.id },
        data: {
          fullName: meta.full_name,
          defaultBranch: meta.default_branch,
          isPrivate: meta.private,
          description: meta.description,
          lastSyncedAt: new Date(),
        },
      });
      return this.prisma.syncJob.update({
        where: { id: job.id },
        data: { status: SyncJobStatus.COMPLETED, finishedAt: new Date() },
      });
    } catch (err) {
      return this.prisma.syncJob.update({
        where: { id: job.id },
        data: {
          status: SyncJobStatus.FAILED,
          finishedAt: new Date(),
          errorMessage: err instanceof Error ? err.message : 'Error sincronizando con GitHub',
        },
      });
    }
  }
}
