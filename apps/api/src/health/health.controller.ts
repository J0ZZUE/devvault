import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { RedisService } from '../redis/redis.service.js';

@Controller('health')
export class HealthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService
  ) {}

  @Get()
  async check() {
    const [postgres, redis] = await Promise.all([this.prisma.ping(), this.redis.ping()]);
    const status = postgres.status === 'up' && redis.status === 'up' ? 'ok' : 'degraded';

    return {
      status,
      version: '0.1.0',
      timestamp: new Date().toISOString(),
      services: {
        postgres,
        redis,
      },
    };
  }
}
