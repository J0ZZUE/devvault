import { Injectable, NotFoundException } from '@nestjs/common';
import { AnalysisRunStatus, FindingSeverity, FindingStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AnalysisQueueService } from './analysis-queue.service.js';

@Injectable()
export class AnalysesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly queue: AnalysisQueueService
  ) {}

  async requestAnalysis(
    workspaceId: string,
    repositoryId: string,
    actorUserId: string,
    input: { profile: string; branch: string; modules: string[]; fixtureId?: string }
  ) {
    const repo = await this.prisma.repository.findFirst({
      where: { id: repositoryId, workspaceId },
    });
    if (!repo) {
      throw new NotFoundException('Repositorio no encontrado en este workspace.');
    }

    const run = await this.prisma.analysisRun.create({
      data: {
        repositoryId: repo.id,
        requestedByUserId: actorUserId,
        profile: input.profile,
        branch: input.branch,
        fixtureId: input.fixtureId ?? null,
        status: AnalysisRunStatus.QUEUED,
        requestedModules: input.modules,
      },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'analysis.requested',
      resourceType: 'analysis_run',
      resourceId: run.id,
      metadata: { repositoryId: repo.id, modules: input.modules, fixtureId: input.fixtureId },
    });

    await this.queue.enqueue(run.id);

    return {
      analysisRunId: run.id,
      status: run.status,
      createdAt: run.createdAt,
      statusUrl: `/api/v1/workspaces/${workspaceId}/analyses/${run.id}`,
    };
  }

  async listByRepository(workspaceId: string, repositoryId: string) {
    const repo = await this.prisma.repository.findFirst({
      where: { id: repositoryId, workspaceId },
    });
    if (!repo) {
      throw new NotFoundException('Repositorio no encontrado en este workspace.');
    }

    return this.prisma.analysisRun.findMany({
      where: { repositoryId: repo.id },
      orderBy: { createdAt: 'desc' },
      include: {
        moduleRuns: true,
        _count: { select: { findings: true, sbomArtifacts: true } },
      },
    });
  }

  async getRun(workspaceId: string, runId: string) {
    const run = await this.prisma.analysisRun.findFirst({
      where: { id: runId, repository: { workspaceId } },
      include: {
        moduleRuns: true,
        findings: true,
        sbomArtifacts: true,
      },
    });
    if (!run) {
      throw new NotFoundException('Ejecución de análisis no encontrada en este workspace.');
    }
    return run;
  }

  async cancelRun(workspaceId: string, runId: string) {
    const run = await this.prisma.analysisRun.findFirst({
      where: { id: runId, repository: { workspaceId } },
    });
    if (!run) {
      throw new NotFoundException('Ejecución de análisis no encontrada.');
    }
    return this.prisma.analysisRun.update({
      where: { id: run.id },
      data: { status: AnalysisRunStatus.CANCELLED, finishedAt: new Date() },
    });
  }

  async listFindings(
    workspaceId: string,
    filters: { repositoryId?: string; severity?: FindingSeverity; status?: FindingStatus }
  ) {
    return this.prisma.finding.findMany({
      where: {
        repository: { workspaceId },
        ...(filters.repositoryId ? { repositoryId: filters.repositoryId } : {}),
        ...(filters.severity ? { severity: filters.severity } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        repository: { select: { id: true, fullName: true } },
      },
    });
  }

  async updateFindingStatus(
    workspaceId: string,
    findingId: string,
    actorUserId: string,
    status: FindingStatus
  ) {
    const finding = await this.prisma.finding.findFirst({
      where: { id: findingId, repository: { workspaceId } },
    });
    if (!finding) {
      throw new NotFoundException('Hallazgo no encontrado en este workspace.');
    }

    const updated = await this.prisma.finding.update({
      where: { id: finding.id },
      data: { status },
    });

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'finding.status.updated',
      resourceType: 'finding',
      resourceId: finding.id,
      metadata: { previousStatus: finding.status, nextStatus: status },
    });

    return updated;
  }

  async listSboms(workspaceId: string, repositoryId: string) {
    return this.prisma.sbomArtifact.findMany({
      where: { repositoryId, repository: { workspaceId } },
      orderBy: { createdAt: 'desc' },
    });
  }
}
