import { Module, OnModuleInit } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { JobController } from "./job.controller";
import { JobService } from "./job.service";
import { JobRepository } from "./repositories";
import { JobQueueService } from "./job-queue.service";
import { JobEventsController } from "./job-events.controller";
import { JobEventsService } from "./job-events.service";
import { WatchItem } from "../watch-item/entities/watch-item.entity";
import { PriceHistory } from "../watch-item/entities/price-history.entity";

@Module({
  imports: [TypeOrmModule.forFeature([WatchItem, PriceHistory])],
  controllers: [JobController, JobEventsController],
  providers: [JobService, JobRepository, JobQueueService, JobEventsService],
  exports: [JobService, JobQueueService, JobEventsService],
})
export class JobModule implements OnModuleInit {
  constructor(private readonly jobRepository: JobRepository) {}

  onModuleInit() {
    this.jobRepository.seedDefault();
    console.log("[JobModule] Seeded default mock jobs ✅");
  }
}
