import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from "@nestjs/common";
import { createClient, RedisClientType } from "redis";

@Injectable()
export class JobQueueService implements OnModuleInit, OnModuleDestroy {
  private client: RedisClientType | null = null;
  private sub: RedisClientType | null = null;
  private initPromise: Promise<void> | null = null;
  private readonly logger = new Logger(JobQueueService.name);

  // TTL для job ключей в секундах (по умолчанию 24 часа)
  private readonly JOB_TTL_SECONDS = parseInt(
    process.env.REDIS_JOB_TTL_SECONDS || "86400",
    10,
  );

  private async ensureRedisClients() {
    if (this.client?.isOpen && this.sub?.isOpen) {
      return;
    }

    if (!this.initPromise) {
      const url = process.env.REDIS_URL || "redis://redis:6379";

      this.initPromise = (async () => {
        if (!this.client) {
          this.client = createClient({ url });
          this.client.on("error", (e: any) => this.logger.error(e));
        }

        if (!this.sub) {
          this.sub = this.client.duplicate();
          this.sub.on("error", (e: any) => this.logger.error(e));
        }

        if (!this.client.isOpen) {
          await this.client.connect();
        }

        if (!this.sub.isOpen) {
          await this.sub.connect();
        }

        this.logger.log(
          `[JobQueueService] connected to redis, TTL=${this.JOB_TTL_SECONDS}s`,
        );
      })()
        .catch((err) => {
          if (this.client && !this.client.isOpen) {
            this.client = null;
          }
          if (this.sub && !this.sub.isOpen) {
            this.sub = null;
          }
          throw err;
        })
        .finally(() => {
          this.initPromise = null;
        });
    }

    await this.initPromise;

    if (!this.client?.isOpen || !this.sub?.isOpen) {
      throw new Error("Redis clients are not connected");
    }
  }

  async onModuleInit() {
    await this.ensureRedisClients();
  }

  async onModuleDestroy() {
    if (this.sub) {
      await this.sub.quit();
      this.sub = null;
    }
    if (this.client) {
      await this.client.quit();
      this.client = null;
    }
  }

  async enqueue(payload: Record<string, any>) {
    await this.ensureRedisClients();
    const client = this.client!;
    const redisJobId = `rjob_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    const key = `job:${redisJobId}`;
    const now = new Date().toISOString();
    await client.hSet(key, {
      payload: JSON.stringify(payload),
      status: "pending",
      created_at: now,
    });
    // Устанавливаем TTL для автоматического удаления
    await client.expire(key, this.JOB_TTL_SECONDS);
    // push redisJobId to queue (list)
    await client.rPush("job_queue", redisJobId);
    return redisJobId;
  }

  async getJobByRedisId(redisJobId: string) {
    await this.ensureRedisClients();
    const client = this.client!;
    const key = `job:${redisJobId}`;
    const data = await client.hGetAll(key);
    if (!data || Object.keys(data).length === 0) return null;
    return {
      redisJobId,
      payload: data.payload ? JSON.parse(data.payload) : null,
      status: data.status,
      created_at: data.created_at,
      started_at: data.started_at ?? null,
      result: data.result ? JSON.parse(data.result) : null,
      error: data.error ?? null,
    };
  }

  async setJobResult(redisJobId: string, result: any) {
    await this.ensureRedisClients();
    const client = this.client!;
    const key = `job:${redisJobId}`;
    await client.hSet(key, {
      status: "done",
      result: JSON.stringify(result),
      finished_at: new Date().toISOString(),
    });
    // Продлеваем TTL для завершенной задачи
    await client.expire(key, this.JOB_TTL_SECONDS);
    // publish event for API to pick up
    await client.publish(
      "job_events",
      JSON.stringify({ redisJobId, status: "done" }),
    );
  }

  async setJobFailed(redisJobId: string, errorMessage: string) {
    await this.ensureRedisClients();
    const client = this.client!;
    const key = `job:${redisJobId}`;
    await client.hSet(key, {
      status: "failed",
      error: errorMessage,
      finished_at: new Date().toISOString(),
    });
    // Продлеваем TTL для задачи с ошибкой
    await client.expire(key, this.JOB_TTL_SECONDS);
    await client.publish(
      "job_events",
      JSON.stringify({ redisJobId, status: "failed", error: errorMessage }),
    );
  }

  // API can subscribe to events with callback
  async subscribe(
    cb: (msg: {
      redisJobId: string;
      status: string;
      result?: any;
      error?: string;
    }) => Promise<void>,
  ) {
    await this.ensureRedisClients();
    const sub = this.sub!;
    await sub.subscribe("job_events", async (message: string) => {
      try {
        const payload = JSON.parse(message);
        await cb(payload);
      } catch (e: any) {
        this.logger.error("failed to handle job_events message", e);
      }
    });
  }
}
