import { z } from 'zod';

export const ServiceCheckSchema = z.object({
  status: z.enum(['up', 'down']),
  latencyMs: z.number().nonnegative(),
  error: z.string().optional(),
});

export const HealthStatusSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  version: z.string().min(1),
  timestamp: z.string().datetime(),
  services: z.object({
    postgres: ServiceCheckSchema,
    redis: ServiceCheckSchema,
  }),
});

export const ProblemDetailsSchema = z.object({
  type: z.string().url(),
  title: z.string().min(1),
  status: z.number().int().min(400).max(599),
  code: z.string().min(1),
  detail: z.string().min(1),
  traceId: z.string().min(1),
});

export const EnvConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3001),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  REDIS_URL: z.string().min(1, 'REDIS_URL es obligatoria'),
});

export type EnvConfig = z.infer<typeof EnvConfigSchema>;
