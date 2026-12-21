import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { GitProvider, InstallationStatus, SyncJobStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GitHubAppAdapter } from './github/github-app.adapter.js';

@Injectable()
export class IntegrationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly githubApp: GitHubAppAdapter
  ) {}

  async list(workspaceId: string) {
    const installations = await this.prisma.gitProviderInstallation.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      githubAppConfigured: this.githubApp.isConfigured(),
      installations,
    };
  }

  async connectGitHub(
    workspaceId: string,
    actorUserId: string,
    input: { externalInstallationId: string; accountLogin: string; accountType: string }
  ) {
    const existing = await this.prisma.gitProviderInstallation.findUnique({
      where: {
        provider_externalInstallationId: {
          provider: GitProvider.GITHUB,
          externalInstallationId: input.externalInstallationId,
        },
      },
    });
    if (existing) {
      throw new ConflictException('Esa instalación de GitHub ya está registrada.');
    }

    const installation = await this.prisma.gitProviderInstallation.create({
      data: {
        workspaceId,
        provider: GitProvider.GITHUB,
        externalInstallationId: input.externalInstallationId,
        accountLogin: input.accountLogin,
        accountType: input.accountType,
        status: InstallationStatus.ACTIVE,
        permissions: {
          metadata: 'read',
          contents: 'read',
          pull_requests: 'read',
          actions: 'read',
          checks: 'read',
          vulnerability_alerts: 'read',
        },
      },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'integration.github.connected',
      resourceType: 'git_provider_installation',
      resourceId: installation.id,
      metadata: {
        externalInstallationId: input.externalInstallationId,
        accountLogin: input.accountLogin,
      },
    });

    return installation;
  }

  async revoke(workspaceId: string, integrationId: string, actorUserId: string) {
    const installation = await this.prisma.gitProviderInstallation.findFirst({
      where: { id: integrationId, workspaceId },
    });
    if (!installation) {
      throw new NotFoundException('Integración no encontrada en este workspace.');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.gitProviderInstallation.update({
        where: { id: installation.id },
        data: { status: InstallationStatus.REVOKED, revokedAt: new Date() },
      });

      await tx.syncJob.updateMany({
        where: {
          repository: { installationId: installation.id },
          status: { in: [SyncJobStatus.QUEUED, SyncJobStatus.RUNNING] },
        },
        data: {
          status: SyncJobStatus.CANCELLED,
          finishedAt: new Date(),
          errorMessage: 'Installation revoked',
        },
      });

      return revoked;
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'integration.revoked',
      resourceType: 'git_provider_installation',
      resourceId: updated.id,
      metadata: { provider: updated.provider },
    });

    return updated;
  }
}
