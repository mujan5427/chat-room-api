import { z } from 'zod';
import { ChatSpeakerSchema } from '../messages/chat-message.schema';

export const StartMessageJobSchema = ChatSpeakerSchema.extend({
  intervalMs: z.number().int().positive(),
  maxCount: z.number().int().positive(),
}).strict();

export const StartMessageJobResponseSchema = z.object({
  ok: z.literal(true),
  jobId: z.string(),
});

export const StopMessageJobResponseSchema = z.object({
  ok: z.literal(true),
  jobId: z.string(),
  stopped: z.boolean(),
});

export const StopAllMessageJobsResponseSchema = z.object({
  ok: z.literal(true),
  stoppedCount: z.number().int().nonnegative(),
});

export const MessageJobErrorResponseSchema = z.object({
  ok: z.literal(false),
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
});

export type StartMessageJobInput = z.infer<typeof StartMessageJobSchema>;
