import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

@ApiTags('meta')
@Controller()
export class AppController {
  @Get()
  @ApiOkResponse({ description: 'Service overview' })
  getRoot() {
    return { name: 'chat-room-api', docs: '/docs', asyncApi: '/asyncapi' };
  }
}
