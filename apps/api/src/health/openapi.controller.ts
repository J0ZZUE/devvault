import { Controller, Get } from '@nestjs/common';

export const OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: 'DevVault API',
    version: '0.2.0',
    description: 'API de DevVault con identidad, sesiones HttpOnly, workspaces, RBAC y auditoría.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': { get: { summary: 'Estado real de API, PostgreSQL 18 y Redis' } },
    '/auth/register': { post: { summary: 'Registro de usuario y workspace personal' } },
    '/auth/login': { post: { summary: 'Inicio de sesión con cookie HttpOnly' } },
    '/auth/logout': { post: { summary: 'Revocación de sesión actual' } },
    '/users/me': { get: { summary: 'Perfil y membresías del usuario autenticado' } },
    '/workspaces': {
      get: { summary: 'Listar workspaces del usuario' },
      post: { summary: 'Crear nuevo workspace' },
    },
    '/workspaces/{workspaceId}/members': {
      get: { summary: 'Listar miembros del workspace' },
      post: { summary: 'Agregar miembro (OWNER/ADMIN)' },
    },
    '/workspaces/{workspaceId}/audit-events': {
      get: { summary: 'Eventos de auditoría (OWNER/ADMIN/SECURITY_ANALYST)' },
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
