import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WatchItem } from "./entities/watch-item.entity";
import { PriceHistory } from "./entities/price-history.entity";
import { Snapshot } from "./entities/snapshot.entity";
import { WatchItemService } from "./watch-item.service";
import { WatchItemController } from "./watch-item.controller";
import { JobModule } from "../job/job.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([WatchItem, PriceHistory, Snapshot]),
    JobModule,
  ],
  controllers: [WatchItemController],
  providers: [WatchItemService],
  exports: [WatchItemService],
})
export class WatchItemModule {}
