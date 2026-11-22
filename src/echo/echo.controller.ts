import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const EchoSchema = z.object({
  message: z.string().min(1).max(500).openapi({ example: 'hello' }),
});
class EchoDto extends createZodDto(EchoSchema) {}

@ApiTags('example')
@Controller('echo')
export class EchoController {
  @Post()
  @ApiCreatedResponse({ type: EchoDto, description: 'Returns the validated request payload' })
  echo(@Body() body: EchoDto): EchoDto {
    return body;
  }
}
