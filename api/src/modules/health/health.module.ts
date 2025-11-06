import { Module } from "@nestjs/common";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { HealthController } from "./health.controller";
import { HealthService } from "./health.service";
import { HealthRepository } from "./repositories";
import { Redis } from "ioredis";

@Module({
  imports: [ConfigModule],
  controllers: [HealthController],
  providers: [
    HealthService,
    HealthRepository,
    {
      provide: "REDIS_CLIENT",
      useFactory: (configService: ConfigService) => {
        const redisUrl = configService.get(
          "REDIS_URL",
          "redis://localhost:6379",
        );
        return new Redis(redisUrl);
      },
      inject: [ConfigService],
    },
  ],
  exports: [HealthService],
})
export class HealthModule {}
