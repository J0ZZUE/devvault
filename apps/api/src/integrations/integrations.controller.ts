import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { z } from 'zod';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { RequireWorkspaceRoles, WorkspaceRoleGuard } from '../workspaces/workspace-role.guard.js';
import { IntegrationsService } from './integrations.service.js';

const ConnectGitHubSchema = z.object({
  externalInstallationId: z.string().trim().min(1),
  accountLogin: z.string().trim().min(1).max(100),
  accountType: z.enum(['User', 'Organization']).default('User'),
});

@Controller('workspaces/:workspaceId/integrations')
@UseGuards(SessionAuthGuard, WorkspaceRoleGuard)
export class IntegrationsController {
  constructor(private readonly integrationsService: IntegrationsService) {}

  @Get()
  async list(@Param('workspaceId') workspaceId: string) {
    return this.integrationsService.list(workspaceId);
  }

  @Post('github/installations')
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  async connectGitHub(
    @Param('workspaceId') workspaceId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = ConnectGitHubSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.integrationsService.connectGitHub(workspaceId, req.auth.user.id, parsed.data);
  }

  @Delete(':integrationId')
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  async revoke(
    @Param('workspaceId') workspaceId: string,
    @Param('integrationId') integrationId: string,
    @Req() req: any
  ) {
    return this.integrationsService.revoke(workspaceId, integrationId, req.auth.user.id);
  }
}
