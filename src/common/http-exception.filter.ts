import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodValidationException } from 'nestjs-zod';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    if (status >= 500) {
      response.status(status).json({ statusCode: status, error: 'Internal Server Error', message: 'An unexpected error occurred', path: request.url });
      return;
    }

    const payload = exception instanceof HttpException ? exception.getResponse() : undefined;
    const body = typeof payload === 'object' && payload !== null ? payload as Record<string, unknown> : {};
    const zodDetails = exception instanceof ZodValidationException
      ? exception.getZodError().issues.map((issue) => ({ field: issue.path.join('.') || 'body', message: issue.message }))
      : undefined;
    const validationErrors = body.errors;
    const details = zodDetails ?? (Array.isArray(body.details)
      ? body.details
      : validationErrors && typeof validationErrors === 'object'
        ? Object.entries(validationErrors as Record<string, unknown>).flatMap(([field, messages]) =>
            (Array.isArray(messages) ? messages : [messages]).map((message) => ({ field, message: String(message) })),
          )
        : undefined);
    response.status(status).json({
      statusCode: status,
      error: typeof body.error === 'string' ? body.error : status === 404 ? 'Not Found' : 'Bad Request',
      message: body.message ?? (typeof payload === 'string' ? payload : 'Request failed'),
      ...(details ? { details } : {}),
      path: request.url,
    });
  }
}
