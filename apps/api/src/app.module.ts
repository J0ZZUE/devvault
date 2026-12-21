import { Module } from '@nestjs/common';
import { AiModule } from './ai/ai.module.js';
import { AnalysesModule } from './analyses/analyses.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { HealthModule } from './health/health.module.js';
import { OpenApiController } from './health/openapi.controller.js';
import { IntegrationsModule } from './integrations/integrations.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { RepositoriesModule } from './repositories/repositories.module.js';
import { WorkspacesModule } from './workspaces/workspaces.module.js';

@Module({
  imports: [
    PrismaModule,
    RedisModule,
    AuditModule,
    AuthModule,
    WorkspacesModule,
    IntegrationsModule,
    RepositoriesModule,
    AnalysesModule,
    ReportsModule,
    AiModule,
    HealthModule,
  ],
  controllers: [OpenApiController],
})
export class AppModule {}
