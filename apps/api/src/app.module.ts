import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module.js';
import { OpenApiController } from './health/openapi.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RedisModule } from './redis/redis.module.js';

@Module({
  imports: [PrismaModule, RedisModule, HealthModule],
  controllers: [OpenApiController],
})
export class AppModule {}
