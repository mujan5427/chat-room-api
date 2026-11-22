import { randomUUID } from 'node:crypto';
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import type { ChatSpeaker } from '../messages/chat-message.schema';
import { ChatMessageService } from '../messages/chat-message.service';
import { DEFAULT_TEST_MESSAGES } from '../messages/default-messages';
import type { StartMessageJobInput } from './message-job.schema';

const MAX_TIMER_DELAY_MS = 2_147_483_647;

type JobState = 'running' | 'completed' | 'stopped';

interface MessageJob {
  id: string;
  sender: ChatSpeaker;
  intervalMs: number;
  maxCount: number;
  sentCount: number;
  state: JobState;
  shuffledMessages: string[];
  messageIndex: number;
  timer?: NodeJS.Timeout;
}

@Injectable()
export class MessageJobsService implements OnModuleDestroy {
  private readonly logger = new Logger(MessageJobsService.name);
  private readonly jobs = new Map<string, MessageJob>();

  constructor(private readonly chatMessageService: ChatMessageService) {}

  start(input: StartMessageJobInput): string {
    const jobId = `job-${randomUUID()}`;
    const job: MessageJob = {
      id: jobId,
      sender: { nickname: input.nickname, identity: input.identity },
      intervalMs: input.intervalMs,
      maxCount: input.maxCount,
      sentCount: 0,
      state: 'running',
      shuffledMessages: this.shuffle([...DEFAULT_TEST_MESSAGES]),
      messageIndex: 0,
    };

    this.jobs.set(jobId, job);
    try {
      this.scheduleNext(job);
      return jobId;
    } catch (error) {
      this.jobs.delete(jobId);
      if (job.timer) clearTimeout(job.timer);
      throw error;
    }
  }

  stop(jobId: string): { jobId: string; stopped: boolean } | undefined {
    const job = this.jobs.get(jobId);
    if (!job) return undefined;

    if (job.state !== 'running') {
      return { jobId, stopped: false };
    }

    this.releaseResources(job);
    job.state = 'stopped';
    return { jobId, stopped: true };
  }

  stopAll(): number {
    let stoppedCount = 0;
    for (const job of this.jobs.values()) {
      if (job.state !== 'running') continue;
      this.releaseResources(job);
      job.state = 'stopped';
      stoppedCount += 1;
    }
    return stoppedCount;
  }

  onModuleDestroy(): void {
    for (const job of this.jobs.values()) {
      this.releaseResources(job);
      if (job.state === 'running') job.state = 'stopped';
    }
  }

  private scheduleNext(job: MessageJob): void {
    if (job.state !== 'running') return;

    const dueAt = Date.now() + job.intervalMs;
    const scheduleChunk = () => {
      const remaining = dueAt - Date.now();
      job.timer = setTimeout(() => {
        job.timer = undefined;
        if (job.state !== 'running') return;
        if (Date.now() < dueAt) {
          scheduleChunk();
          return;
        }
        this.sendNext(job);
      }, Math.min(Math.max(remaining, 1), MAX_TIMER_DELAY_MS));
    };

    scheduleChunk();
  }

  private sendNext(job: MessageJob): void {
    try {
      this.chatMessageService.createAndBroadcast(this.nextMessage(job), job.sender);
      job.sentCount += 1;
      if (job.sentCount >= job.maxCount) {
        job.state = 'completed';
        this.releaseResources(job);
        return;
      }
      this.scheduleNext(job);
    } catch {
      job.state = 'stopped';
      this.releaseResources(job);
      this.logger.error(`Message job ${job.id} stopped after an unexpected broadcast error.`);
    }
  }

  private nextMessage(job: MessageJob): string {
    if (job.messageIndex >= job.shuffledMessages.length) {
      job.shuffledMessages = this.shuffle([...DEFAULT_TEST_MESSAGES]);
      job.messageIndex = 0;
    }
    return job.shuffledMessages[job.messageIndex++];
  }

  private shuffle(messages: string[]): string[] {
    for (let index = messages.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [messages[index], messages[swapIndex]] = [messages[swapIndex], messages[index]];
    }
    return messages;
  }

  private releaseResources(job: MessageJob): void {
    if (job.timer) clearTimeout(job.timer);
    job.timer = undefined;
    job.shuffledMessages.length = 0;
    job.messageIndex = 0;
  }
}
