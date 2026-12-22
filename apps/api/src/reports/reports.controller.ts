import { BadRequestException, Controller, Get, Param, Query, Req, Res, StreamableFile, UseGuards } from '@nestjs/common';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { WorkspaceRoleGuard } from '../workspaces/workspace-role.guard.js';
import { ReportsService } from './reports.service.js';

@Controller('workspaces/:workspaceId')
@UseGuards(SessionAuthGuard, WorkspaceRoleGuard)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('overview')
  async getOverview(@Param('workspaceId') workspaceId: string) {
    return this.reportsService.getWorkspaceOverview(workspaceId);
  }

  @Get('dependencies')
  async listDependencies(@Param('workspaceId') workspaceId: string) {
    return this.reportsService.listWorkspaceDependencies(workspaceId);
  }

  @Get('repositories/:repositoryId/compare')
  async compareRuns(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string,
    @Query('baseRunId') baseRunId: string | undefined,
    @Query('targetRunId') targetRunId: string | undefined
  ) {
    if (!baseRunId || !targetRunId) {
      throw new BadRequestException('Se requieren baseRunId y targetRunId.');
    }
    return this.reportsService.compareRuns(workspaceId, repositoryId, baseRunId, targetRunId);
  }

  @Get('repositories/:repositoryId/reports/export')
  async exportReport(
    @Param('workspaceId') workspaceId: string,
    @Param('repositoryId') repositoryId: string,
    @Req() req: any,
    @Res({ passthrough: true }) res: any,
    @Query('format') format = 'json'
  ) {
    if (format !== 'json' && format !== 'csv' && format !== 'pdf') {
      throw new BadRequestException('Formato no soportado. Use json, csv o pdf.');
    }
    const result = await this.reportsService.exportRepositoryReport(
      workspaceId,
      repositoryId,
      req.auth.user.id,
      format
    );
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    if (format === 'pdf') {
      return new StreamableFile(result.body as Buffer);
    }
    return result.body;
  }
}
