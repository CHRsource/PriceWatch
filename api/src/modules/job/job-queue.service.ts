import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from "@nestjs/common";
import { createClient, RedisClientType } from "redis";

@Injectable()
export class JobQueueService implements OnModuleInit, OnModuleDestroy {
  private client: RedisClientType;
  private sub: RedisClientType;
  private readonly logger = new Logger(JobQueueService.name);

  async onModuleInit() {
    const url = process.env.REDIS_URL || "redis://redis:6379";
    this.client = createClient({ url });
    this.sub = this.client.duplicate();
    this.client.on("error", (e: any) => this.logger.error(e));
    this.sub.on("error", (e: any) => this.logger.error(e));
    await this.client.connect();
    await this.sub.connect();
    this.logger.log("[JobQueueService] connected to redis");
  }

  async onModuleDestroy() {
    if (this.sub) await this.sub.quit();
    if (this.client) await this.client.quit();
  }

  async enqueue(payload: Record<string, any>) {
    const redisJobId = `rjob_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const key = `job:${redisJobId}`;
    const now = new Date().toISOString();
    await this.client.hSet(key, {
      payload: JSON.stringify(payload),
      status: "pending",
      created_at: now,
    });
    // push redisJobId to queue (list)
    await this.client.rPush("job_queue", redisJobId);
    return redisJobId;
  }

  async getJobByRedisId(redisJobId: string) {
    const key = `job:${redisJobId}`;
    const data = await this.client.hGetAll(key);
    if (!data || Object.keys(data).length === 0) return null;
    return {
      redisJobId,
      payload: data.payload ? JSON.parse(data.payload) : null,
      status: data.status,
      created_at: data.created_at,
      result: data.result ? JSON.parse(data.result) : null,
      error: data.error ?? null,
    };
  }

  async setJobResult(redisJobId: string, result: any) {
    const key = `job:${redisJobId}`;
    await this.client.hSet(key, {
      status: "done",
      result: JSON.stringify(result),
      finished_at: new Date().toISOString(),
    });
    // publish event for API to pick up
    await this.client.publish(
      "job_events",
      JSON.stringify({ redisJobId, status: "done" }),
    );
  }

  async setJobFailed(redisJobId: string, errorMessage: string) {
    const key = `job:${redisJobId}`;
    await this.client.hSet(key, {
      status: "failed",
      error: errorMessage,
      finished_at: new Date().toISOString(),
    });
    await this.client.publish(
      "job_events",
      JSON.stringify({ redisJobId, status: "failed" }),
    );
  }

  // API can subscribe to events with callback
  async subscribe(
    cb: (msg: { redisJobId: string; status: string }) => Promise<void>,
  ) {
    await this.sub.subscribe("job_events", async (message: string) => {
      try {
        const payload = JSON.parse(message);
        await cb(payload);
      } catch (e: any) {
        this.logger.error("failed to handle job_events message", e);
      }
    });
  }
}
