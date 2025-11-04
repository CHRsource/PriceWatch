import { Injectable } from "@nestjs/common";
import { HealthRepository } from "./repositories";
import { HealthResponseDto, ReadinessResponseDto } from "./dto";
import * as client from "prom-client";

@Injectable()
export class HealthService {
  private readonly register: client.Registry;

  constructor(private readonly healthRepository: HealthRepository) {
    this.register = new client.Registry();
    client.collectDefaultMetrics({ register: this.register });
  }

  getHealthStatus(): HealthResponseDto {
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
    };
  }

  async getReadiness(): Promise<ReadinessResponseDto> {
    const [dbStatus, redisStatus] = await Promise.all([
      this.healthRepository.checkDatabase(),
      this.healthRepository.checkRedis(),
    ]);

    const overallStatus = dbStatus && redisStatus ? "ok" : "error";

    return {
      status: overallStatus,
      details: {
        database: dbStatus,
        redis: redisStatus,
      },
      timestamp: new Date().toISOString(),
    };
  }

  async getMetrics(): Promise<string> {
    return await this.register.metrics();
  }
}
