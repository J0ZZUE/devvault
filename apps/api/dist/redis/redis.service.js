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
import { Redis } from 'ioredis';
import { validateEnv } from '../config/env.js';
let RedisService = class RedisService {
    client;
    constructor() {
        const env = validateEnv();
        this.client = new Redis(env.REDIS_URL, {
            lazyConnect: true,
            maxRetriesPerRequest: 1,
            connectTimeout: 3000,
        });
    }
    async ping() {
        const start = Date.now();
        try {
            if (this.client.status === 'wait') {
                await this.client.connect();
            }
            const res = await this.client.ping();
            return {
                status: res === 'PONG' ? 'up' : 'down',
                latencyMs: Date.now() - start,
            };
        }
        catch (err) {
            return {
                status: 'down',
                latencyMs: Date.now() - start,
                error: err instanceof Error ? err.message : 'Error de conexión a Redis',
            };
        }
    }
    async onModuleDestroy() {
        if (this.client.status !== 'end') {
            await this.client.quit();
        }
    }
};
RedisService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [])
], RedisService);
export { RedisService };
