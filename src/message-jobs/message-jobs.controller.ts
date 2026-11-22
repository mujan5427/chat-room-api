import { Body, Controller, HttpStatus, Logger, Param, Post, Res } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { zodToOpenAPI } from 'nestjs-zod';
import type { Response } from 'express';
import {
  MessageJobErrorResponseSchema,
  StartMessageJobResponseSchema,
  StartMessageJobSchema,
  StopMessageJobResponseSchema,
} from './message-job.schema';
import { MessageJobsService } from './message-jobs.service';

@ApiTags('message-jobs')
@Controller('message-jobs')
export class MessageJobsController {
  private readonly logger = new Logger(MessageJobsController.name);

  constructor(private readonly messageJobsService: MessageJobsService) {}

  @Post()
  @ApiOperation({ summary: 'Start a repeating job that broadcasts preset chat messages.' })
  @ApiBody({ schema: zodToOpenAPI(StartMessageJobSchema) })
  @ApiCreatedResponse({ schema: zodToOpenAPI(StartMessageJobResponseSchema) })
  @ApiBadRequestResponse({ schema: zodToOpenAPI(MessageJobErrorResponseSchema) })
  @ApiInternalServerErrorResponse({ schema: zodToOpenAPI(MessageJobErrorResponseSchema) })
  start(@Body() body: unknown, @Res() response: Response): void {
    const parsed = StartMessageJobSchema.safeParse(body);
    if (!parsed.success) {
      response.status(HttpStatus.BAD_REQUEST).json({
        ok: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues
            .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
            .join('; '),
        },
      });
      return;
    }

    try {
      response
        .status(HttpStatus.CREATED)
        .json({ ok: true, jobId: this.messageJobsService.start(parsed.data) });
    } catch {
      this.logger.error('Unable to start a message job.');
      response
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(this.internalError('Unable to start message job.'));
    }
  }

  @Post(':jobId/stop')
  @ApiOperation({ summary: 'Stop a repeating chat message job.' })
  @ApiOkResponse({ schema: zodToOpenAPI(StopMessageJobResponseSchema) })
  @ApiNotFoundResponse({ schema: zodToOpenAPI(MessageJobErrorResponseSchema) })
  @ApiInternalServerErrorResponse({ schema: zodToOpenAPI(MessageJobErrorResponseSchema) })
  stop(@Param('jobId') jobId: string, @Res() response: Response): void {
    try {
      const result = this.messageJobsService.stop(jobId);
      if (!result) {
        response.status(HttpStatus.NOT_FOUND).json({
          ok: false,
          error: { code: 'JOB_NOT_FOUND', message: 'Message job was not found.' },
        });
        return;
      }
      response.status(HttpStatus.OK).json({ ok: true, ...result });
    } catch {
      this.logger.error('Unable to stop a message job.');
      response
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json(this.internalError('Unable to stop message job.'));
    }
  }

  private internalError(message: string) {
    return { ok: false, error: { code: 'INTERNAL_ERROR', message } };
  }
}
