import {
  BadRequestException,
  Controller,
  Headers,
  HttpCode,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { GitProvider, InstallationStatus, SyncJobStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { verifyGitHubWebhookSignature } from './github/github-crypto.util.js';

@Controller('webhooks/github')
export class GitHubWebhooksController {
  constructor(private readonly prisma: PrismaService) {}

  @Post()
  @HttpCode(202)
  async handleWebhook(
    @Req() req: any,
    @Res({ passthrough: true }) res: any,
    @Headers('x-hub-signature-256') signature: string | undefined,
    @Headers('x-github-delivery') deliveryId: string | undefined,
    @Headers('x-github-event') event: string | undefined
  ) {
    const secret = process.env.GITHUB_WEBHOOK_SECRET;
    if (!secret) {
      throw new ServiceUnavailableException('GITHUB_WEBHOOK_SECRET no está configurado.');
    }

    const rawBody = req.rawBody as Buffer | undefined;
    if (!verifyGitHubWebhookSignature(rawBody, signature, secret)) {
      throw new UnauthorizedException('Firma HMAC-SHA256 inválida.');
    }

    if (!deliveryId || !event) {
      throw new BadRequestException('Faltan encabezados X-GitHub-Delivery o X-GitHub-Event.');
    }

    const existing = await this.prisma.webhookDelivery.findUnique({
      where: { deliveryId },
    });
    if (existing) {
      res.status(200);
      return { accepted: true, duplicate: true, deliveryId };
    }

    const payload = (req.body ?? {}) as Record<string, any>;

    await this.prisma.webhookDelivery.create({
      data: {
        provider: GitProvider.GITHUB,
        deliveryId,
        event,
        signatureValid: true,
        payloadSummary: {
          action: payload.action ?? null,
          installationId: payload.installation?.id ?? null,
          repository: payload.repository?.full_name ?? null,
        },
      },
    });

    if (event === 'installation' && (payload.action === 'deleted' || payload.action === 'suspend')) {
      const extId = payload.installation?.id ? String(payload.installation.id) : null;
      if (extId) {
        const nextStatus =
          payload.action === 'deleted' ? InstallationStatus.REVOKED : InstallationStatus.SUSPENDED;
        const inst = await this.prisma.gitProviderInstallation.findUnique({
          where: {
            provider_externalInstallationId: {
              provider: GitProvider.GITHUB,
              externalInstallationId: extId,
            },
          },
        });
        if (inst) {
          await this.prisma.gitProviderInstallation.update({
            where: { id: inst.id },
            data: {
              status: nextStatus,
              ...(nextStatus === InstallationStatus.REVOKED ? { revokedAt: new Date() } : {}),
            },
          });
          await this.prisma.syncJob.updateMany({
            where: {
              repository: { installationId: inst.id },
              status: { in: [SyncJobStatus.QUEUED, SyncJobStatus.RUNNING] },
            },
            data: {
              status: SyncJobStatus.CANCELLED,
              finishedAt: new Date(),
              errorMessage: `GitHub installation ${payload.action}`,
            },
          });
        }
      }
    }

    if (event === 'push' && payload.repository?.id) {
      const extRepoId = String(payload.repository.id);
      const repos = await this.prisma.repository.findMany({
        where: { provider: GitProvider.GITHUB, externalId: extRepoId },
      });
      for (const repo of repos) {
        await this.prisma.syncJob.create({
          data: {
            repositoryId: repo.id,
            trigger: 'webhook',
            status: SyncJobStatus.QUEUED,
          },
        });
      }
    }

    return { accepted: true, duplicate: false, deliveryId, event };
  }
}
