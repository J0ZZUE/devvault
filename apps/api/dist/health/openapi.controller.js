var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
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
let OpenApiController = class OpenApiController {
    getOpenApi() {
        return OPENAPI_DOCUMENT;
    }
};
__decorate([
    Get('docs-json'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], OpenApiController.prototype, "getOpenApi", null);
OpenApiController = __decorate([
    Controller()
], OpenApiController);
export { OpenApiController };
