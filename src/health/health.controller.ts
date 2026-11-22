import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodSerializerDto, zodToOpenAPI } from 'nestjs-zod';
import { z } from 'zod';

const HealthResponseSchema = z.object({
  status: z.literal('ok').describe('Service status.'),
  version: z.string().describe('Short SHA of the deployed commit.'),
});
class HealthResponse extends createZodDto(HealthResponseSchema) {}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ZodSerializerDto(HealthResponse)
  @ApiOkResponse({ schema: zodToOpenAPI(HealthResponseSchema) })
  getHealth(): HealthResponse {
    return { status: 'ok', version: process.env.RENDER_GIT_COMMIT?.slice(0, 7) || 'local' };
  }
}
