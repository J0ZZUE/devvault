import { Controller, Get } from '@nestjs/common';

export const OPENAPI_DOCUMENT = {
  openapi: '3.1.0',
  info: {
    title: 'DevVault API',
    version: '0.1.0',
    description: 'API base de la plataforma de inteligencia y seguridad de repositorios DevVault.',
  },
  servers: [{ url: '/api/v1' }],
  paths: {
    '/health': {
      get: {
        summary: 'Estado real de la API, PostgreSQL 18 y Redis',
        responses: {
          '200': {
            description: 'Estado de los servicios del sistema',
          },
        },
      },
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
