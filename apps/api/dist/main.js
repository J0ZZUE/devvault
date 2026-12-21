import 'dotenv/config';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ProblemDetailsFilter } from './common/filters/problem-details.filter.js';
import { validateEnv } from './config/env.js';
async function bootstrap() {
    const env = validateEnv();
    const app = await NestFactory.create(AppModule);
    app.setGlobalPrefix('api/v1');
    app.useGlobalFilters(new ProblemDetailsFilter());
    app.enableCors({
        origin: env.CORS_ORIGIN,
        credentials: true,
    });
    app.enableShutdownHooks();
    await app.listen(env.PORT);
    console.log(`[DevVault API] Escuchando en http://localhost:${env.PORT}/api/v1`);
}
bootstrap().catch((err) => {
    console.error('[DevVault API] Error fatal al iniciar:', err);
    process.exit(1);
});
