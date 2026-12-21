import { Controller, Get } from '@nestjs/common';

export const OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: 'DevVault API',
    version: '0.3.0',
    description:
      'API de DevVault con identidad, sesiones HttpOnly, workspaces, RBAC, auditoría, integración GitHub App y catálogo de repositorios.',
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
  },
};

@Controller()
export class OpenApiController {
  @Get('docs-json')
  getOpenApi() {
    return OPENAPI_DOCUMENT;
  }
}
