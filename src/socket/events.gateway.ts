import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { z } from 'zod';
import { getClientOrigins } from '../common/origins';

const RoomJoinSchema = z.object({
  nickname: z.string().trim().min(1).max(32),
  identity: z.enum(['host', 'member']),
});

const MessageSendSchema = z.object({
  content: z.string().trim().min(1).max(5000),
});

type Speaker = z.infer<typeof RoomJoinSchema>;
type ErrorAcknowledgement = {
  ok: false;
  error: { code: string; message: string };
};
type JoinAcknowledgement = { ok: true } | ErrorAcknowledgement;
type MessageAcknowledgement = { ok: true; messageId: string } | ErrorAcknowledgement;

interface ChatMessage {
  messageId: string;
  roomId: string;
  content: string;
  createdAt: string;
  sender: Speaker;
}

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
  private readonly roomId = process.env.CHAT_ROOM_ID?.trim() || 'room-123';

  @WebSocketServer()
  private server!: Server;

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

  @SubscribeMessage('room:join')
  async handleRoomJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ): Promise<JoinAcknowledgement> {
    delete client.data.speaker;
    delete client.data.roomId;
    if (client.rooms.has(this.roomId)) {
      try {
        await client.leave(this.roomId);
      } catch {
        return this.errorAcknowledgement('ROOM_JOIN_FAILED', 'Unable to join the room.');
      }
    }

    const parsed = RoomJoinSchema.safeParse(payload);
    if (!parsed.success) {
      return this.errorAcknowledgement('INVALID_PAYLOAD', this.validationMessage(parsed.error));
    }

    try {
      await client.join(this.roomId);
      client.data.speaker = parsed.data;
      client.data.roomId = this.roomId;
      return { ok: true };
    } catch {
      try {
        if (client.rooms.has(this.roomId)) await client.leave(this.roomId);
      } catch {
        this.logger.warn(`Unable to clean up room membership for socket ${client.id}`);
      }
      this.logger.warn(`Failed to join room for socket ${client.id}`);
      return this.errorAcknowledgement('ROOM_JOIN_FAILED', 'Unable to join the room.');
    }
  }

  @SubscribeMessage('message:send')
  handleMessageSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: unknown,
  ): MessageAcknowledgement {
    const speaker = client.data.speaker as Speaker | undefined;
    const hasJoinedRoom =
      client.connected &&
      client.data.roomId === this.roomId &&
      client.rooms.has(this.roomId) &&
      speaker !== undefined;

    if (!hasJoinedRoom) {
      return this.errorAcknowledgement('ROOM_NOT_JOINED', 'Socket has not joined the room.');
    }

    const parsed = MessageSendSchema.safeParse(payload);
    if (!parsed.success) {
      return this.errorAcknowledgement('INVALID_PAYLOAD', this.validationMessage(parsed.error));
    }

    const message: ChatMessage = {
      messageId: `msg-${randomUUID()}`,
      roomId: this.roomId,
      content: parsed.data.content,
      createdAt: new Date().toISOString(),
      sender: { nickname: speaker.nickname, identity: speaker.identity },
    };

    try {
      this.server.to(this.roomId).emit('message:new', message);
      return { ok: true, messageId: message.messageId };
    } catch {
      this.logger.error(`Failed to broadcast a message to room ${this.roomId}`);
      return this.errorAcknowledgement('MESSAGE_SEND_FAILED', 'Unable to send the message.');
    }
  }

  private errorAcknowledgement(code: string, message: string): ErrorAcknowledgement {
    return { ok: false, error: { code, message } };
  }

  private validationMessage(error: z.ZodError): string {
    return error.issues
      .map((issue) => `${issue.path.join('.') || 'payload'}: ${issue.message}`)
      .join('; ');
  }
}
