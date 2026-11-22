import { z } from 'zod';

export const ChatSpeakerSchema = z.object({
  nickname: z.string().trim().min(1).max(32),
  identity: z.enum(['host', 'member']),
});

export const MessageContentSchema = z.object({
  content: z.string().trim().min(1).max(5000),
});

export type ChatSpeaker = z.infer<typeof ChatSpeakerSchema>;

export interface ChatMessage {
  messageId: string;
  roomId: string;
  content: string;
  createdAt: string;
  sender: ChatSpeaker;
}
