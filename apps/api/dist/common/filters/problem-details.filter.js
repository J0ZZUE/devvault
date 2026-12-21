var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import crypto from 'node:crypto';
import { Catch, HttpException, HttpStatus } from '@nestjs/common';
export function buildProblemDetails(status, code, title, detail, traceId = crypto.randomUUID()) {
    return {
        type: `https://devvault.example/errors/${code.toLowerCase()}`,
        title,
        status,
        code,
        detail,
        traceId,
    };
}
let ProblemDetailsFilter = class ProblemDetailsFilter {
    catch(exception, host) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse();
        const request = ctx.getRequest();
        const traceId = request?.headers?.['x-trace-id'] || crypto.randomUUID();
        if (exception instanceof HttpException) {
            const status = exception.getStatus();
            const raw = exception.getResponse();
            const detail = typeof raw === 'string'
                ? raw
                : raw.message?.toString() ?? exception.message;
            response
                .status(status)
                .json(buildProblemDetails(status, `HTTP_${status}`, exception.name, detail, String(traceId)));
            return;
        }
        const status = HttpStatus.INTERNAL_SERVER_ERROR;
        response
            .status(status)
            .json(buildProblemDetails(status, 'INTERNAL_SERVER_ERROR', 'Internal Server Error', 'Ocurrió un error inesperado procesando la solicitud.', String(traceId)));
    }
};
ProblemDetailsFilter = __decorate([
    Catch()
], ProblemDetailsFilter);
export { ProblemDetailsFilter };
