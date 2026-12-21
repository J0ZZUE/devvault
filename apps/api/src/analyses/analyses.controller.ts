import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { FindingSeverity, FindingStatus, WorkspaceRole } from '@prisma/client';
import { z } from 'zod';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { RequireWorkspaceRoles, WorkspaceRoleGuard } from '../workspaces/workspace-role.guard.js';
import { AnalysesService } from './analyses.service.js';

const RequestAnalysisSchema = z.object({
  profile: z.enum(['quick', 'standard', 'deep', 'custom']).default('standard'),
  branch: z.string().trim().min(1).default('main'),
  modules: z.array(z.enum(['syft', 'semgrep-ce', 'betterleaks'])).min(1).default(['syft']),
  fixtureId: z.string().trim().min(1).default('T-02-ts-deps'),
});

const UpdateFindingStatusSchema = z.object({
  status: z.enum(['OPEN', 'CONFIRMED', 'IN_REVIEW', 'ACCEPTED', 'MITIGATED', 'FALSE_POSITIVE']),
});

@Controller('workspaces/:workspaceId')
@UseGuards(SessionAuthGuard, WorkspaceRoleGuard)
export class AnalysesController {
  constructor(private readonly analysesService: AnalysesService) {}

  @Post('repositories/:repositoryId/analyses')
  @HttpCode(202)
  @RequireWorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MAINTAINER,
    WorkspaceRole.DEVELOPER
  )
  async requestAnalysis(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = RequestAnalysisSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.analysesService.requestAnalysis(workspaceId, repositoryId, req.auth.user.id, parsed.data);
  }

  @Get('repositories/:repositoryId/analyses')
  async listByRepository(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string
  ) {
    return this.analysesService.listByRepository(workspaceId, repositoryId);
  }

  @Get('analyses/:runId')
  async getRun(@Param('workspaceId') workspaceId: string, @Param('runId') runId: string) {
    return this.analysesService.getRun(workspaceId, runId);
  }

  @Post('analyses/:runId/cancel')
  @HttpCode(200)
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN, WorkspaceRole.MAINTAINER)
  async cancelRun(@Param('workspaceId') workspaceId: string, @Param('runId') runId: string) {
    return this.analysesService.cancelRun(workspaceId, runId);
  }

  @Get('findings')
  async listFindings(
    @Param('workspaceId') workspaceId: string,
    @Query('repositoryId') repositoryId?: string,
    @Query('severity') severity?: FindingSeverity,
    @Query('status') status?: FindingStatus
  ) {
    return this.analysesService.listFindings(workspaceId, { repositoryId, severity, status });
  }

  @Patch('findings/:findingId/status')
  @RequireWorkspaceRoles(
    WorkspaceRole.OWNER,
    WorkspaceRole.ADMIN,
    WorkspaceRole.MAINTAINER,
    WorkspaceRole.SECURITY_ANALYST
  )
  async updateFindingStatus(
    @Param('workspaceId') workspaceId: string,
    @Param('findingId') findingId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = UpdateFindingStatusSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.analysesService.updateFindingStatus(
      workspaceId,
      findingId,
      req.auth.user.id,
      parsed.data.status
    );
  }

  @Get('repositories/:repositoryId/sboms')
  async listSboms(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string
  ) {
    return this.analysesService.listSboms(workspaceId, repositoryId);
  }
}
