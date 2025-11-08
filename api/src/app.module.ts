import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ScheduleModule } from "@nestjs/schedule";
import { AuthModule } from "./modules/auth/auth.module";
import { UserModule } from "./modules/user/user.module";
import { WatchItemModule } from "./modules/watch-item/watch-item.module";
import { NotificationModule } from "./modules/notification/notification.module";
import { SourceModule } from "./modules/source/source.module";
import { JobModule } from "./modules/job/job.module";
import { ExtractorModule } from "./modules/extractor/extractor.module";
import { HealthModule } from "./modules/health/health.module";
import { AdminModule } from "./modules/admin/admin.module";
import { SchedulerModule } from "./modules/scheduler/scheduler.module";

@Module({
  imports: [
    // Configuration
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ".env",
    }),

    // Scheduler
    ScheduleModule.forRoot(),

    // Database
    TypeOrmModule.forRoot({
      type: "postgres",
      host: process.env.DB_HOST || "localhost",
      port: parseInt(process.env.DB_PORT || "5432", 10),
      username: process.env.DB_USERNAME || "postgres",
      password: process.env.DB_PASSWORD || "postgres",
      database: process.env.DB_DATABASE || "pricewatch",
      entities: [__dirname + "/**/*.entity{.ts,.js}"],
      synchronize: process.env.NODE_ENV !== "production",
      logging: process.env.NODE_ENV === "development",
    }),

    // Feature modules
    AuthModule,
    UserModule,
    WatchItemModule,
    NotificationModule,
    SourceModule,
    JobModule,
    ExtractorModule,
    HealthModule,
    AdminModule,
    SchedulerModule,
  ],
})
export class AppModule {}
