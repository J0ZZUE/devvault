import { Injectable, NotFoundException } from '@nestjs/common';
import { FindingStatus } from '@prisma/client';
import { AuditService } from '../audit/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { generateEditorialReportPdf } from './pdf-report.util.js';
import {
  type ComparableComponent,
  diffFindings,
  diffSbomComponents,
  findingsToCsv,
} from './reports.util.js';

export const REPORT_LIMITATIONS_DISCLAIMER =
  'Este informe refleja únicamente los analizadores ejecutados sobre el snapshot indicado y no constituye una certificación de seguridad.';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService
  ) {}

  async getWorkspaceOverview(workspaceId: string) {
    const [repositoriesCount, analysisRunsCount, openFindings, reposWithSboms, recentRuns] =
      await Promise.all([
        this.prisma.repository.count({ where: { workspaceId } }),
        this.prisma.analysisRun.count({ where: { repository: { workspaceId } } }),
        this.prisma.finding.groupBy({
          by: ['severity'],
          where: {
            repository: { workspaceId },
            status: {
              in: [FindingStatus.OPEN, FindingStatus.CONFIRMED, FindingStatus.IN_REVIEW],
            },
          },
          _count: { _all: true },
        }),
        this.prisma.repository.findMany({
          where: { workspaceId },
          select: {
            id: true,
            sbomArtifacts: {
              orderBy: { createdAt: 'desc' },
              take: 1,
              select: { componentCount: true },
            },
          },
        }),
        this.prisma.analysisRun.findMany({
          where: { repository: { workspaceId } },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            repository: { select: { id: true, fullName: true } },
            _count: { select: { findings: true, sbomArtifacts: true } },
          },
        }),
      ]);

    const openFindingsBySeverity: Record<string, number> = {
      CRITICAL: 0,
      HIGH: 0,
      MEDIUM: 0,
      LOW: 0,
      INFO: 0,
    };
    for (const row of openFindings) {
      openFindingsBySeverity[row.severity] = row._count._all;
    }

    const totalDependencies = reposWithSboms.reduce(
      (sum, repo) => sum + (repo.sbomArtifacts[0]?.componentCount ?? 0),
      0
    );

    return {
      repositoriesCount,
      analysisRunsCount,
      totalDependencies,
      openFindingsBySeverity,
      recentRuns,
    };
  }

  async listWorkspaceDependencies(workspaceId: string) {
    const repos = await this.prisma.repository.findMany({
      where: { workspaceId },
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        sbomArtifacts: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    const items: {
      repositoryId: string;
      repositoryName: string;
      format: string;
      sourceTool: string;
      sourceVersion: string;
      name: string;
      version: string | null;
      type: string | null;
      generatedAt: Date;
    }[] = [];

    for (const repo of repos) {
      const sbom = repo.sbomArtifacts[0];
      if (!sbom) continue;
      const components = Array.isArray(sbom.components)
        ? (sbom.components as unknown as ComparableComponent[])
        : [];
      for (const comp of components) {
        items.push({
          repositoryId: repo.id,
          repositoryName: repo.fullName,
          format: sbom.format,
          sourceTool: sbom.sourceTool,
          sourceVersion: sbom.sourceVersion,
          name: comp.name,
          version: comp.version ?? null,
          type: comp.type ?? null,
          generatedAt: sbom.createdAt,
        });
      }
    }

    return items;
  }

  async compareRuns(
    workspaceId: string,
    repositoryId: string,
    baseRunId: string,
    targetRunId: string
  ) {
    const [baseRun, targetRun] = await Promise.all([
      this.prisma.analysisRun.findFirst({
        where: { id: baseRunId, repositoryId, repository: { workspaceId } },
        include: { findings: true, sbomArtifacts: { take: 1, orderBy: { createdAt: 'desc' } } },
      }),
      this.prisma.analysisRun.findFirst({
        where: { id: targetRunId, repositoryId, repository: { workspaceId } },
        include: { findings: true, sbomArtifacts: { take: 1, orderBy: { createdAt: 'desc' } } },
      }),
    ]);

    if (!baseRun || !targetRun) {
      throw new NotFoundException('Una o ambas ejecuciones de análisis no existen en este repositorio.');
    }

    const baseComponents = Array.isArray(baseRun.sbomArtifacts[0]?.components)
      ? (baseRun.sbomArtifacts[0].components as unknown as ComparableComponent[])
      : [];
    const targetComponents = Array.isArray(targetRun.sbomArtifacts[0]?.components)
      ? (targetRun.sbomArtifacts[0].components as unknown as ComparableComponent[])
      : [];

    return {
      baseRunId: baseRun.id,
      targetRunId: targetRun.id,
      findings: diffFindings(baseRun.findings, targetRun.findings),
      dependencies: diffSbomComponents(baseComponents, targetComponents),
      disclaimer: REPORT_LIMITATIONS_DISCLAIMER,
    };
  }

  async exportRepositoryReport(
    workspaceId: string,
    repositoryId: string,
    actorUserId: string,
    format: 'json' | 'csv' | 'pdf'
  ) {
    const repo = await this.prisma.repository.findFirst({
      where: { id: repositoryId, workspaceId },
    });
    if (!repo) {
      throw new NotFoundException('Repositorio no encontrado en este workspace.');
    }

    const [latestRun, findings, latestSbom] = await Promise.all([
      this.prisma.analysisRun.findFirst({
        where: { repositoryId: repo.id },
        orderBy: { createdAt: 'desc' },
        include: { moduleRuns: true },
      }),
      this.prisma.finding.findMany({
        where: { repositoryId: repo.id },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.sbomArtifact.findFirst({
        where: { repositoryId: repo.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    await this.audit.record({
      workspaceId,
      actorUserId,
      action: 'report.exported',
      resourceType: 'repository',
      resourceId: repo.id,
      metadata: { format, findingsCount: findings.length },
    });

    if (format === 'pdf') {
      const pdf = generateEditorialReportPdf({
        repositoryName: repo.fullName,
        defaultBranch: repo.defaultBranch,
        generatedAt: new Date().toISOString(),
        runId: latestRun?.id ?? null,
        commitSha: latestRun?.id ?? null,
        sbomComponentCount: latestSbom?.componentCount ?? 0,
        findings: findings.map((f) => ({
          severity: f.severity,
          ruleId: f.title,
          filePath: f.filePath,
          status: f.status,
          tool: f.sourceTool,
        })),
        disclaimer: REPORT_LIMITATIONS_DISCLAIMER,
      });
      return {
        contentType: 'application/pdf',
        filename: `devvault-report-${repo.id}.pdf`,
        body: pdf,
      };
    }

    if (format === 'csv') {
      return {
        contentType: 'text/csv; charset=utf-8',
        filename: `devvault-report-${repo.id}.csv`,
        body: findingsToCsv(findings),
      };
    }

    return {
      contentType: 'application/json; charset=utf-8',
      filename: `devvault-report-${repo.id}.json`,
      body: {
        generatedAt: new Date().toISOString(),
        methodology: 'Análisis estático e inventario de componentes con contenedores aislados.',
        limitations: REPORT_LIMITATIONS_DISCLAIMER,
        repository: {
          id: repo.id,
          fullName: repo.fullName,
          defaultBranch: repo.defaultBranch,
          provider: repo.provider,
        },
        latestRun,
        findings,
        latestSbom,
      },
    };
  }
}
