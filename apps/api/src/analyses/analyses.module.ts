import { Module } from '@nestjs/common';
import { AnalysesController } from './analyses.controller.js';
import { AnalysesService } from './analyses.service.js';
import { AnalysisQueueService } from './analysis-queue.service.js';
import { ScanRunnerService } from './scan-runner.service.js';

@Module({
  controllers: [AnalysesController],
  providers: [AnalysesService, AnalysisQueueService, ScanRunnerService],
})
export class AnalysesModule {}
