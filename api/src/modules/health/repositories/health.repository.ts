import { Injectable, Inject } from "@nestjs/common";
import { DataSource } from "typeorm";
import { Redis } from "ioredis";

@Injectable()
export class HealthRepository {
  constructor(
    private readonly dataSource: DataSource,
    @Inject("REDIS_CLIENT") private readonly redisClient: Redis,
  ) {}

  async checkDatabase(): Promise<boolean> {
    try {
      await this.dataSource.query("SELECT 1");
      return true;
    } catch (error) {
      console.error("[HealthRepository] DB check failed:", error.message);
      return false;
    }
  }

  async checkRedis(): Promise<boolean> {
    try {
      const pong = await this.redisClient.ping();
      return pong === "PONG";
    } catch (error) {
      console.error("[HealthRepository] Redis check failed:", error.message);
      return false;
    }
  }
}
