import { Module } from '@nestjs/common';
import { IntegrationsModule } from '../integrations/integrations.module.js';
import { AnalysesController } from './analyses.controller.js';
import { AnalysesService } from './analyses.service.js';
import { AnalysisQueueService } from './analysis-queue.service.js';
import { GitHubSnapshotFetcher } from './github-snapshot.fetcher.js';
import { ScanRunnerService } from './scan-runner.service.js';

@Module({
  imports: [IntegrationsModule],
  controllers: [AnalysesController],
  providers: [AnalysesService, AnalysisQueueService, ScanRunnerService, GitHubSnapshotFetcher],
})
export class AnalysesModule {}
