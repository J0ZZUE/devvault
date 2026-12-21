import { BadRequestException, Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { z } from 'zod';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { RequireWorkspaceRoles, WorkspaceRoleGuard } from '../workspaces/workspace-role.guard.js';
import { RepositoriesService } from './repositories.service.js';

const ImportRepositorySchema = z.object({
  fullName: z.string().trim().min(3).max(200),
  externalId: z.string().trim().min(1).optional(),
  defaultBranch: z.string().trim().min(1).optional(),
  isPrivate: z.boolean().optional(),
  installationId: z.string().optional(),
  description: z.string().max(500).optional(),
});

@Controller('workspaces/:workspaceId/repositories')
@UseGuards(SessionAuthGuard, WorkspaceRoleGuard)
export class RepositoriesController {
  constructor(private readonly repositoriesService: RepositoriesService) {}

  @Get()
  async list(@Param('workspaceId') workspaceId: string) {
    return this.repositoriesService.list(workspaceId);
  }

  @Post('import')
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MAINTAINER)
  async importRepo(
    @Param('workspaceId') workspaceId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = ImportRepositorySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.repositoriesService.importRepository(workspaceId, req.auth.user.id, parsed.data);
  }

  @Get(':repositoryId')
  async getById(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string
  ) {
    return this.repositoriesService.getById(workspaceId, repositoryId);
  }

  @Post(':repositoryId/sync')
  @RequireWorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MAINTAINER,
    WorkspaceRole.DEVELOPER
  )
  async sync(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string
  ) {
    return this.repositoriesService.syncRepository(workspaceId, repositoryId);
  }
}
