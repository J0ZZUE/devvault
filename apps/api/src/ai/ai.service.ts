import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { sanitizeUntrustedText, synthesizeEvidenceReply } from './ai-guard.util.js';

@Injectable()
export class AiService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async getSettings(workspaceId: string) {
    const ws = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { aiEnabled: true },
    });
    if (!ws) throw new NotFoundException('Workspace no encontrado.');
    return {
      aiEnabled: ws.aiEnabled,
      externalProviderConfigured: false,
    };
  }

  async updateSettings(workspaceId: string, actorUserId: string, aiEnabled: boolean) {
    const updated = await this.prisma.workspace.update({
      where: { id: workspaceId },
      data: { aiEnabled },
      select: { id: true, aiEnabled: true },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'ai.settings.updated',
      resourceType: 'workspace',
      resourceId: workspaceId,
      metadata: { aiEnabled },
    });

    return {
      aiEnabled: updated.aiEnabled,
      externalProviderConfigured: false,
    };
  }

  private async assertAiEnabled(workspaceId: string) {
    const ws = await this.prisma.workspace.findUnique({
      where: { id: workspaceId },
      select: { aiEnabled: true },
    });
    if (!ws?.aiEnabled) {
      throw new ForbiddenException(
        'El Asistente IA está desactivado en este workspace. Un OWNER o ADMIN debe habilitarlo explícitamente.'
      );
    }
  }

  async listConversations(workspaceId: string) {
    return this.prisma.aiConversation.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async createConversation(
    workspaceId: string,
    userId: string,
    input: { title: string; repositoryId?: string }
  ) {
    await this.assertAiEnabled(workspaceId);
    return this.prisma.aiConversation.create({
      data: {
        workspaceId,
        userId,
        repositoryId: input.repositoryId ?? null,
        title: sanitizeUntrustedText(input.title),
      },
    });
  }

  async listMessages(workspaceId: string, conversationId: string) {
    const conv = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, workspaceId },
    });
    if (!conv) {
      throw new NotFoundException('Conversación no encontrada en este workspace.');
    }
    return this.prisma.aiMessage.findMany({
      where: { conversationId: conv.id },
      orderBy: { createdAt: 'asc' },
    });
  }

  async sendMessage(
    workspaceId: string,
    conversationId: string,
    actorUserId: string,
    content: string
  ) {
    await this.assertAiEnabled(workspaceId);
    const conv = await this.prisma.aiConversation.findFirst({
      where: { id: conversationId, workspaceId },
    });
    if (!conv) {
      throw new NotFoundException('Conversación no encontrada en este workspace.');
    }

    const userMsg = await this.prisma.aiMessage.create({
      data: {
        conversationId: conv.id,
        role: 'user',
        content: sanitizeUntrustedText(content),
      },
    });

    const repoScope = conv.repositoryId
      ? { repositoryId: conv.repositoryId, repository: { workspaceId } }
      : { repository: { workspaceId } };

    const [repositoriesCount, findings, sboms, latestRun] = await Promise.all([
      this.prisma.repository.count({
        where: conv.repositoryId ? { id: conv.repositoryId, workspaceId } : { workspaceId },
      }),
      this.prisma.finding.findMany({
        where: repoScope,
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
      this.prisma.sbomArtifact.findMany({
        where: repoScope,
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: { repository: { select: { fullName: true } } },
      }),
      this.prisma.analysisRun.findFirst({
        where: repoScope,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const reply = synthesizeEvidenceReply(content, {
      repositoriesCount,
      findings,
      sboms: sboms.map((s) => ({
        id: s.id,
        format: s.format,
        componentCount: s.componentCount,
        repositoryName: s.repository.fullName,
      })),
      latestRun,
    });

    const assistantMsg = await this.prisma.aiMessage.create({
      data: {
        conversationId: conv.id,
        role: 'assistant',
        content: reply.content,
        references: reply.references as unknown as Prisma.InputJsonValue,
      },
    });

    await this.prisma.aiConversation.update({
      where: { id: conv.id },
      data: { updatedAt: new Date() },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'ai.message.sent',
      resourceType: 'ai_conversation',
      resourceId: conv.id,
      metadata: { referencesCount: reply.references.length },
    });

    return { userMessage: userMsg, assistantMessage: assistantMsg };
  }
}
