import crypto from 'node:crypto';
import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';

export function buildProblemDetails(
  status: number,
  code: string,
  title: string,
  detail: string,
  traceId: string = crypto.randomUUID()
) {
  return {
    type: `https://devvault.example/errors/${code.toLowerCase()}`,
    title,
    status,
    code,
    detail,
    traceId,
  };
}

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();
    const traceId = request?.headers?.['x-trace-id'] || crypto.randomUUID();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const raw = exception.getResponse();
      const detail =
        typeof raw === 'string'
          ? raw
          : (raw as { message?: string | string[] }).message?.toString() ?? exception.message;
      response
        .status(status)
        .json(buildProblemDetails(status, `HTTP_${status}`, exception.name, detail, String(traceId)));
      return;
    }

    const status = HttpStatus.INTERNAL_SERVER_ERROR;
    response
      .status(status)
      .json(
        buildProblemDetails(
          status,
          'INTERNAL_SERVER_ERROR',
          'Internal Server Error',
          'Ocurrió un error inesperado procesando la solicitud.',
          String(traceId)
        )
      );
  }
}
