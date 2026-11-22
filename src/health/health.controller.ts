import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const HealthResponseSchema = z.object({
  status: z.literal('ok').openapi({ example: 'ok' }),
  version: z.string().openapi({ example: 'a1b2c3d' }),
});
class HealthResponse extends createZodDto(HealthResponseSchema) {}

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOkResponse({ type: HealthResponse })
  getHealth(): HealthResponse {
    return { status: 'ok', version: process.env.RENDER_GIT_COMMIT?.slice(0, 7) || 'local' };
  }
}
