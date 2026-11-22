import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthModule } from './health/health.module';
import { EventsGateway } from './socket/events.gateway';
import { EchoController } from './echo/echo.controller';

@Module({
  imports: [HealthModule],
  controllers: [AppController, EchoController],
  providers: [EventsGateway],
})
export class AppModule {}
