import crypto from 'node:crypto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddMemberInput, CreateWorkspaceInput } from './workspaces.schemas.js';

function slugifyWorkspace(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return `${base || 'workspace'}-${crypto.randomBytes(3).toString('hex')}`;
}

@Injectable()
export class WorkspacesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async listForUser(userId: string) {
    const memberships = await this.prisma.workspaceMember.findMany({
      where: { userId },
      include: { workspace: true },
      orderBy: { createdAt: 'asc' },
    });
    return memberships.map((m) => ({
      ...m.workspace,
      role: m.role,
    }));
  }

  async create(userId: string, input: CreateWorkspaceInput) {
    return this.prisma.$transaction(async (tx) => {
      const workspace = await tx.workspace.create({
        data: {
          name: input.name,
          slug: slugifyWorkspace(input.name),
          isPersonal: false,
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId,
          role: WorkspaceRole.OWNER,
        },
      });

      await tx.auditEvent.create({
        data: {
          workspaceId: workspace.id,
          actorUserId: userId,
          action: 'workspace.created',
          resourceType: 'workspace',
          resourceId: workspace.id,
          metadata: { isPersonal: false },
        },
      });

      return { ...workspace, role: WorkspaceRole.OWNER };
    });
  }

  async listMembers(workspaceId: string) {
    return this.prisma.workspaceMember.findMany({
      where: { workspaceId },
      orderBy: { createdAt: 'asc' },
      include: {
        user: {
          select: { id: true, email: true, name: true, createdAt: true },
        },
      },
    });
  }

  async addMember(workspaceId: string, actorUserId: string, input: AddMemberInput) {
    const targetUser = await this.prisma.user.findUnique({ where: { email: input.email } });
    if (!targetUser) {
      throw new NotFoundException('No existe un usuario registrado con ese correo electrónico.');
    }

    const existing = await this.prisma.workspaceMember.findUnique({
      where: { workspaceId_userId: { workspaceId, userId: targetUser.id } },
    });
    if (existing) {
      throw new ConflictException('Ese usuario ya pertenece al workspace.');
    }

    const membership = await this.prisma.workspaceMember.create({
      data: {
        workspaceId,
        userId: targetUser.id,
        role: input.role,
      },
      include: {
        user: {
          select: { id: true, email: true, name: true, createdAt: true },
        },
      },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'member.added',
      resourceType: 'workspace_member',
      resourceId: membership.id,
      metadata: { targetEmail: targetUser.email, role: input.role },
    });

    return membership;
  }

  async listAuditEvents(workspaceId: string) {
    return this.audit.listByWorkspace(workspaceId);
  }
}
