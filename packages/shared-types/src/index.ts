export type WorkspaceRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MAINTAINER'
  | 'DEVELOPER'
  | 'VIEWER'
  | 'SECURITY_ANALYST';

export type AnalysisStatus =
  | 'queued'
  | 'preparing'
  | 'running'
  | 'partial'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type FindingSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type ServiceCheckStatus = 'up' | 'down';

export interface ServiceCheck {
  status: ServiceCheckStatus;
  latencyMs: number;
  error?: string;
}

export interface HealthStatusResponse {
  status: 'ok' | 'degraded';
  version: string;
  timestamp: string;
  services: {
    postgres: ServiceCheck;
    redis: ServiceCheck;
  };
}

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  code: string;
  detail: string;
  traceId: string;
}
