import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Interval } from "@nestjs/schedule";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WatchItem } from "../watch-item/entities/watch-item.entity";
import { JobService } from "../job/job.service";
import { WatchItemStatus } from "../../common/enums";

@Injectable()
export class WatchItemSchedulerService {
  private readonly logger = new Logger(WatchItemSchedulerService.name);
  private readonly enabled: boolean;
  private readonly batchLimit: number;

  constructor(
    @InjectRepository(WatchItem)
    private readonly watchItemRepository: Repository<WatchItem>,
    private readonly jobService: JobService,
    private readonly configService: ConfigService,
  ) {
    this.enabled =
      this.configService.get<string>("SCHEDULER_ENABLED", "true") === "true";
    this.batchLimit = parseInt(
      this.configService.get<string>("SCHEDULER_BATCH_LIMIT", "100"),
      10,
    );

    if (this.enabled) {
      this.logger.log(
        `Scheduler initialized: enabled=${this.enabled}, batchLimit=${this.batchLimit}`,
      );
    } else {
      this.logger.log("Scheduler is disabled");
    }
  }

  @Interval(parseInt(process.env.SCHEDULER_INTERVAL_MS || "60000", 10) || 60000)
  async scheduleDueWatchItems(): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const startTime = Date.now();
    let foundCount = 0;
    let enqueuedCount = 0;
    let errorCount = 0;

    try {
      // Fetch due watch items using raw query for better control
      const dueItems = await this.watchItemRepository
        .createQueryBuilder("watch_item")
        .where("watch_item.status = :status", {
          status: WatchItemStatus.ACTIVE,
        })
        .andWhere(
          `(watch_item.last_checked_at IS NULL OR 
           watch_item.last_checked_at <= NOW() - (watch_item.check_interval_min || ' minutes')::INTERVAL)`,
        )
        .orderBy("watch_item.last_checked_at", "ASC", "NULLS FIRST")
        .limit(this.batchLimit)
        .getMany();

      foundCount = dueItems.length;

      if (foundCount === 0) {
        this.logger.debug("No due watch items found");
        return;
      }

      this.logger.log(`Found ${foundCount} due watch items to check`);

      // Process each due item
      for (const item of dueItems) {
        try {
          // Create scan job
          await this.jobService.createScanJob(item.url, item.id, item.user_id);

          // Update watch item status to pending immediately to prevent duplicate scheduling
          await this.watchItemRepository.update(item.id, {
            status: WatchItemStatus.PENDING,
            last_checked_at: new Date(),
          });

          enqueuedCount++;
        } catch (error) {
          errorCount++;
          this.logger.error(
            `Failed to enqueue watch item ${item.id}: ${error.message}`,
            error.stack,
          );
        }
      }

      const duration = Date.now() - startTime;
      this.logger.log(
        `Scheduler run completed: found=${foundCount}, enqueued=${enqueuedCount}, errors=${errorCount}, duration=${duration}ms`,
      );
    } catch (error) {
      this.logger.error(`Scheduler run failed: ${error.message}`, error.stack);
    }
  }

  /**
   * Manual trigger for debugging purposes
   */
  async triggerManually(): Promise<{
    found: number;
    enqueued: number;
    errors: number;
  }> {
    if (!this.enabled) {
      throw new Error("Scheduler is disabled");
    }

    await this.scheduleDueWatchItems();

    // Return summary (this is a simplified version, you might want to track these in class properties)
    return {
      found: 0,
      enqueued: 0,
      errors: 0,
    };
  }
}
