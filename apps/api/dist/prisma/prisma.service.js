var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { validateEnv } from '../config/env.js';
let PrismaService = class PrismaService extends PrismaClient {
    constructor() {
        const env = validateEnv();
        const adapter = new PrismaPg({ connectionString: env.DATABASE_URL });
        super({ adapter });
    }
    async onModuleInit() {
        await this.$connect();
    }
    async onModuleDestroy() {
        await this.$disconnect();
    }
    async ping() {
        const start = Date.now();
        try {
            await this.$queryRaw `SELECT 1`;
            return { status: 'up', latencyMs: Date.now() - start };
        }
        catch (err) {
            return {
                status: 'down',
                latencyMs: Date.now() - start,
                error: err instanceof Error ? err.message : 'Error de conexión a PostgreSQL',
            };
        }
    }
};
PrismaService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [])
], PrismaService);
export { PrismaService };
