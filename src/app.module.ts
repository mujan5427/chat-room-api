import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthModule } from './health/health.module';
import { EventsGateway } from './socket/events.gateway';
import { EchoController } from './echo/echo.controller';
import { ChatMessageService } from './messages/chat-message.service';
import { MessageJobsController } from './message-jobs/message-jobs.controller';
import { MessageJobsService } from './message-jobs/message-jobs.service';

@Module({
  imports: [HealthModule],
  controllers: [AppController, EchoController, MessageJobsController],
  providers: [ChatMessageService, MessageJobsService, EventsGateway],
})
export class AppModule {}
