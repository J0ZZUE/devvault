import { Controller, Get } from '@nestjs/common';

export const OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: 'DevVault API',
    version: '1.0.0-alpha',
    description:
      'API de DevVault con identidad, sesiones HttpOnly, workspaces, RBAC, auditoría, integración GitHub App, motor de análisis BullMQ + Docker, reportes JSON/CSV y asistente IA opt-in.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': { get: { summary: 'Estado real de API, PostgreSQL 18 y Redis' } },
    '/auth/register': { post: { summary: 'Registro de usuario y workspace personal' } },
    '/auth/login': { post: { summary: 'Inicio de sesión con cookie HttpOnly' } },
    '/auth/logout': { post: { summary: 'Revocación de sesión actual' } },
    '/users/me': { get: { summary: 'Perfil y membresías del usuario autenticado' } },
    '/workspaces': { get: { summary: 'Listar workspaces' }, post: { summary: 'Crear workspace' } },
    '/workspaces/{workspaceId}/members': {
      get: { summary: 'Listar miembros' },
      post: { summary: 'Agregar miembro (OWNER/ADMIN)' },
    },
    '/workspaces/{workspaceId}/audit-events': {
      get: { summary: 'Eventos de auditoría (OWNER/ADMIN/SECURITY_ANALYST)' },
    },
    '/workspaces/{workspaceId}/integrations': {
      get: { summary: 'Estado de GitHub App e instalaciones conectadas' },
    },
    '/workspaces/{workspaceId}/integrations/github/installations': {
      post: { summary: 'Registrar instalación autorizada de GitHub App (OWNER/ADMIN)' },
    },
    '/workspaces/{workspaceId}/integrations/{integrationId}': {
      delete: { summary: 'Revocar integración y cancelar sync jobs (OWNER/ADMIN)' },
    },
    '/webhooks/github': {
      post: { summary: 'Receptor de webhooks GitHub con HMAC-SHA256 y deduplicación' },
    },
    '/workspaces/{workspaceId}/repositories': {
      get: { summary: 'Listar repositorios autorizados' },
    },
    '/workspaces/{workspaceId}/repositories/import': {
      post: { summary: 'Importar repositorio (OWNER/ADMIN/MAINTAINER)' },
    },
    '/workspaces/{workspaceId}/repositories/{repositoryId}/sync': {
      post: { summary: 'Solicitar sincronización manual del repositorio' },
    },
    '/workspaces/{workspaceId}/repositories/{repositoryId}/analyses': {
      post: { summary: 'Encolar análisis aislado en BullMQ + Docker' },
      get: { summary: 'Listar ejecuciones de análisis del repositorio' },
    },
    '/workspaces/{workspaceId}/analyses/{runId}': {
      get: { summary: 'Consultar detalle de ejecución, hallazgos y SBOM' },
    },
    '/workspaces/{workspaceId}/analyses/{runId}/cancel': {
      post: { summary: 'Cancelar ejecución de análisis' },
    },
    '/workspaces/{workspaceId}/findings': {
      get: { summary: 'Listar hallazgos normalizados con filtros' },
    },
    '/workspaces/{workspaceId}/findings/{findingId}/status': {
      patch: { summary: 'Actualizar estado de triage (OWNER/ADMIN/MAINTAINER/SECURITY_ANALYST)' },
    },
    '/workspaces/{workspaceId}/repositories/{repositoryId}/sboms': {
      get: { summary: 'Listar artefactos SBOM generados' },
    },
    '/workspaces/{workspaceId}/overview': {
      get: { summary: 'Métricas reales del workspace' },
    },
    '/workspaces/{workspaceId}/dependencies': {
      get: { summary: 'Inventario de dependencias desde el último SBOM' },
    },
    '/workspaces/{workspaceId}/repositories/{repositoryId}/compare': {
      get: { summary: 'Comparativa histórica entre dos ejecuciones' },
    },
    '/workspaces/{workspaceId}/repositories/{repositoryId}/reports/export': {
      get: { summary: 'Exportar reporte JSON o CSV' },
    },
    '/workspaces/{workspaceId}/ai/settings': {
      get: { summary: 'Consultar configuración opt-in de IA' },
      patch: { summary: 'Habilitar o deshabilitar IA (OWNER/ADMIN)' },
    },
    '/workspaces/{workspaceId}/ai/conversations': {
      get: { summary: 'Listar conversaciones de IA del workspace' },
      post: { summary: 'Crear conversación de IA' },
    },
    '/workspaces/{workspaceId}/ai/conversations/{conversationId}/messages': {
      get: { summary: 'Listar mensajes de una conversación' },
      post: { summary: 'Enviar consulta basada en evidencia' },
    },
  },
};

@Controller()
export class OpenApiController {
  @Get('docs-json')
  getOpenApi() {
    return OPENAPI_DOCUMENT;
  }
}
