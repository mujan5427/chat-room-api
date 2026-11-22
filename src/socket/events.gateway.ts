import { Logger } from '@nestjs/common';
import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway } from '@nestjs/websockets';
import type { Socket } from 'socket.io';
import { getClientOrigins } from '../common/origins';

@WebSocketGateway({
  cors: { origin: getClientOrigins(), credentials: true },
  transports: ['websocket'],
  allowRequest: (request, callback) => {
    const origin = request.headers.origin;
    callback(null, !origin || getClientOrigins().includes(origin));
  },
})
export class EventsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(EventsGateway.name);
  handleConnection(client: Socket) {
    const origin = client.handshake.headers.origin;
    if (origin && !getClientOrigins().includes(origin)) {
      client.disconnect(true);
      return;
    }
    this.logger.log(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('ping')
  handlePing(client: Socket, payload: unknown) {
    const data = payload ?? { timestamp: Date.now() };
    client.emit('pong', data);
    return;
  }
}
