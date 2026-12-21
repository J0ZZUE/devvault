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
      externalId: string;
      defaultBranch: string;
      isPrivate: boolean;
      installationId?: string;
      description?: string;
    }
  ) {
    const existing = await this.prisma.repository.findUnique({
      where: {
        workspaceId_provider_externalId: {
          workspaceId,
          provider: GitProvider.GITHUB,
          externalId: input.externalId,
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
        externalId: input.externalId,
        fullName: input.fullName,
        defaultBranch: input.defaultBranch,
        isPrivate: input.isPrivate,
        description: input.description ?? null,
        branches: {
          create: {
            name: input.defaultBranch,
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

    if (!this.githubApp.isConfigured() || !repo.installation) {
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
      const meta = await this.githubApp.fetchRepositoryMetadata(
        repo.installation.externalInstallationId,
        repo.fullName
      );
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
