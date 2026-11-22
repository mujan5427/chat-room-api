import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodSerializerDto } from 'nestjs-zod';
import { z } from 'zod';

const EchoSchema = z.object({
  message: z.string().min(1).max(500).describe('The message to echo, from 1 to 500 characters.'),
});
class EchoDto extends createZodDto(EchoSchema) {}

@ApiTags('example')
@Controller('echo')
export class EchoController {
  @Post()
  @ZodSerializerDto(EchoDto)
  @ApiCreatedResponse({ type: EchoDto, description: 'Returns the validated request payload' })
  echo(@Body() body: EchoDto): EchoDto {
    return body;
  }
}
