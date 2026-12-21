import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { AnalysisModuleStatus, AnalysisRunStatus, Prisma } from '@prisma/client';
import { Job, Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';
import { validateEnv } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { GitHubSnapshotFetcher } from './github-snapshot.fetcher.js';
import { ScanRunnerService } from './scan-runner.service.js';

export const ANALYSIS_QUEUE_NAME = 'devvault-analyses';

@Injectable()
export class AnalysisQueueService implements OnModuleInit, OnModuleDestroy {
  private queue!: Queue;
  private worker!: Worker;
  private queueConn!: Redis;
  private workerConn!: Redis;

  constructor(
    private readonly prisma: PrismaService,
    private readonly scanRunner: ScanRunnerService,
    private readonly snapshotFetcher: GitHubSnapshotFetcher
  ) {}

  onModuleInit() {
    const env = validateEnv();
    this.queueConn = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });
    this.workerConn = new Redis(env.REDIS_URL, { maxRetriesPerRequest: null });

    this.queue = new Queue(ANALYSIS_QUEUE_NAME, { connection: this.queueConn as any });
    this.worker = new Worker(
      ANALYSIS_QUEUE_NAME,
      async (job: Job<{ analysisRunId: string }>) => {
        await this.processRun(job.data.analysisRunId);
      },
      { connection: this.workerConn as any, concurrency: 1 }
    );
  }

  async enqueue(analysisRunId: string) {
    await this.queue.add(
      'run-analysis',
      { analysisRunId },
      {
        jobId: analysisRunId,
        removeOnComplete: 50,
        removeOnFail: 50,
      }
    );
  }

  private async processRun(analysisRunId: string) {
    const run = await this.prisma.analysisRun.findUnique({
      where: { id: analysisRunId },
      include: {
        repository: {
          include: { installation: true },
        },
      },
    });
    if (!run || run.status === AnalysisRunStatus.CANCELLED) {
      return;
    }

    let snapshotPath: string;
    let cleanup: (() => void) | null = null;

    if (run.fixtureId) {
      try {
        snapshotPath = this.scanRunner.resolveFixturePath(run.fixtureId);
      } catch (err) {
        await this.prisma.analysisRun.update({
          where: { id: run.id },
          data: {
            status: AnalysisRunStatus.FAILED,
            finishedAt: new Date(),
            errorMessage: err instanceof Error ? err.message : 'Fixture inválido',
          },
        });
        return;
      }
    } else {
      await this.prisma.analysisRun.update({
        where: { id: run.id },
        data: { status: AnalysisRunStatus.PREPARING, startedAt: new Date() },
      });

      try {
        const fetched = await this.snapshotFetcher.fetchSnapshot({
          fullName: run.repository.fullName,
          branch: run.branch || run.repository.defaultBranch,
          isPrivate: run.repository.isPrivate,
          externalInstallationId: run.repository.installation?.externalInstallationId ?? null,
        });
        snapshotPath = fetched.snapshotDir;
        cleanup = fetched.cleanup;
      } catch (err) {
        await this.prisma.analysisRun.update({
          where: { id: run.id },
          data: {
            status: AnalysisRunStatus.FAILED,
            finishedAt: new Date(),
            errorMessage:
              err instanceof Error ? err.message : 'No se pudo descargar el snapshot de GitHub',
          },
        });
        return;
      }
    }

    await this.prisma.analysisRun.update({
      where: { id: run.id },
      data: { status: AnalysisRunStatus.RUNNING, startedAt: run.startedAt ?? new Date() },
    });

    const modules = Array.isArray(run.requestedModules)
      ? (run.requestedModules as string[])
      : ['syft'];

    let okCount = 0;
    let failCount = 0;

    try {
      for (const analyzerId of modules) {
        const moduleRun = await this.prisma.analysisModuleRun.create({
          data: {
            analysisRunId: run.id,
            analyzerId,
            analyzerVersion: 'pinned',
            status: AnalysisModuleStatus.RUNNING,
          },
        });

        try {
          const result = await this.scanRunner.executeModule(analyzerId, snapshotPath);
          okCount += 1;

          for (const f of result.findings) {
            await this.prisma.finding.create({
              data: {
                repositoryId: run.repositoryId,
                analysisRunId: run.id,
                category: f.category,
                severity: f.severity,
                title: f.title,
                message: f.message,
                sourceTool: f.sourceTool,
                sourceVersion: f.sourceVersion,
                externalId: f.externalId,
                filePath: f.filePath,
                lineNumber: f.lineNumber,
                evidence: f.evidence as Prisma.InputJsonValue,
              },
            });
          }

          if (result.sbom) {
            await this.prisma.sbomArtifact.create({
              data: {
                repositoryId: run.repositoryId,
                analysisRunId: run.id,
                format: result.sbom.format,
                sourceTool: result.sbom.sourceTool,
                sourceVersion: result.sbom.sourceVersion,
                componentCount: result.sbom.componentCount,
                components: result.sbom.components as Prisma.InputJsonValue,
              },
            });
          }

          await this.prisma.analysisModuleRun.update({
            where: { id: moduleRun.id },
            data: {
              analyzerVersion: result.analyzerVersion,
              status: AnalysisModuleStatus.COMPLETED,
              durationMs: result.durationMs,
              findingsCount: result.findings.length,
            },
          });
        } catch (err) {
          failCount += 1;
          await this.prisma.analysisModuleRun.update({
            where: { id: moduleRun.id },
            data: {
              status: AnalysisModuleStatus.FAILED,
              errorMessage: err instanceof Error ? err.message : 'Error ejecutando analizador',
            },
          });
        }
      }
    } finally {
      cleanup?.();
    }

    const finalStatus =
      okCount > 0 && failCount === 0
        ? AnalysisRunStatus.COMPLETED
        : okCount > 0 && failCount > 0
          ? AnalysisRunStatus.PARTIAL
          : AnalysisRunStatus.FAILED;

    await this.prisma.analysisRun.update({
      where: { id: run.id },
      data: { status: finalStatus, finishedAt: new Date() },
    });
  }

  async onModuleDestroy() {
    await this.worker?.close();
    await this.queue?.close();
    await this.workerConn?.quit();
    await this.queueConn?.quit();
  }
}
