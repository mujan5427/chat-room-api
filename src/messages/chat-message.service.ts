import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { Server } from 'socket.io';
import type { ChatMessage, ChatSpeaker } from './chat-message.schema';
import { ChatSpeakerSchema, MessageContentSchema } from './chat-message.schema';

@Injectable()
export class ChatMessageService {
  private server?: Server;
  readonly roomId = process.env.CHAT_ROOM_ID?.trim() || 'room-123';

  attachServer(server: Server): void {
    this.server = server;
  }

  createAndBroadcast(content: string, sender: ChatSpeaker): ChatMessage {
    const parsedContent = MessageContentSchema.parse({ content });
    const parsedSender = ChatSpeakerSchema.parse(sender);
    if (!this.server) {
      throw new Error('Socket.IO server is not initialized.');
    }

    const message: ChatMessage = {
      messageId: `msg-${randomUUID()}`,
      roomId: this.roomId,
      content: parsedContent.content,
      createdAt: new Date().toISOString(),
      sender: parsedSender,
    };
    this.server.to(this.roomId).emit('message:new', message);
    return message;
  }
}
