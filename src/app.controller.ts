import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { zodToOpenAPI } from 'nestjs-zod';
import { z } from 'zod';

const ServiceOverviewSchema = z.object({
  name: z.literal('chat-room-api'),
  docs: z.literal('/docs'),
  asyncApi: z.literal('/asyncapi'),
});

@ApiTags('meta')
@Controller()
export class AppController {
  @Get()
  @ApiOkResponse({
    description: 'Service overview',
    schema: zodToOpenAPI(ServiceOverviewSchema),
  })
  getRoot(): z.infer<typeof ServiceOverviewSchema> {
    return { name: 'chat-room-api', docs: '/docs', asyncApi: '/asyncapi' };
  }
}
