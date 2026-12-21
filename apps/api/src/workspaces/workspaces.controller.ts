import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { RequireWorkspaceRoles, WorkspaceRoleGuard } from './workspace-role.guard.js';
import { AddMemberSchema, CreateWorkspaceSchema } from './workspaces.schemas.js';
import { WorkspacesService } from './workspaces.service.js';

@Controller('workspaces')
@UseGuards(SessionAuthGuard)
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) {}

  @Get()
  async list(@Req() req: any) {
    return this.workspacesService.listForUser(req.auth.user.id);
  }

  @Post()
  async create(@Req() req: any, @Body() body: unknown) {
    const parsed = CreateWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.workspacesService.create(req.auth.user.id, parsed.data);
  }

  @Get(':workspaceId/members')
  @UseGuards(WorkspaceRoleGuard)
  async listMembers(@Param('workspaceId') workspaceId: string) {
    return this.workspacesService.listMembers(workspaceId);
  }

  @Post(':workspaceId/members')
  @UseGuards(WorkspaceRoleGuard)
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  async addMember(
    @Param('workspaceId') workspaceId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = AddMemberSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.workspacesService.addMember(workspaceId, req.auth.user.id, parsed.data);
  }

  @Get(':workspaceId/audit-events')
  @UseGuards(WorkspaceRoleGuard)
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.SECURITY_ANALYST)
  async listAuditEvents(@Param('workspaceId') workspaceId: string) {
    return this.workspacesService.listAuditEvents(workspaceId);
  }
}
