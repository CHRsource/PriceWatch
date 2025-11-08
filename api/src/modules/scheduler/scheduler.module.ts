import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WatchItemSchedulerService } from "./watch-item-scheduler.service";
import { WatchItem } from "../watch-item/entities/watch-item.entity";
import { JobModule } from "../job/job.module";

@Module({
  imports: [TypeOrmModule.forFeature([WatchItem]), JobModule],
  providers: [WatchItemSchedulerService],
  exports: [WatchItemSchedulerService],
})
export class SchedulerModule {}
