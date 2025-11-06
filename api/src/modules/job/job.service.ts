import { Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { JobRepository } from "./repositories";
import { Job } from "./entities";
import { FindJobsDto } from "./dto";
import { JobQueueService } from "./job-queue.service";
import { JobEventsService } from "./job-events.service";
import { WatchItem } from "../watch-item/entities/watch-item.entity";
import { PriceHistory } from "../watch-item/entities/price-history.entity";
import { WatchItemStatus } from "../../common/enums";

@Injectable()
export class JobService implements OnModuleInit {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly queue: JobQueueService,
    @InjectRepository(WatchItem)
    private readonly watchItemRepository: Repository<WatchItem>,
    @InjectRepository(PriceHistory)
    private readonly priceHistoryRepository: Repository<PriceHistory>,
    private readonly jobEventsService: JobEventsService,
  ) {}

  async onModuleInit() {
    console.log("[JobService] Setting up Redis subscription for job_events");
    // подписываемся на события от воркера
    await this.queue.subscribe(
      async ({ redisJobId, status, result: eventResult }) => {
        console.log(
          `[JobService] Received job event: redisJobId=${redisJobId}, status=${status}`,
        );
        const r = await this.queue.getJobByRedisId(redisJobId);
        if (!r) {
          console.log(`[JobService] Job not found in Redis: ${redisJobId}`);
          return;
        }
        // Здесь предполагаем, что ты сохраняешь связь redisJobId <-> local job id
        // Если ты сохранил redis_job_id в JobRepository, ищем job по redis_job_id:
        const job = this.jobRepository
          .findAll({})
          .jobs.find((j) => (j as any).redis_job_id === redisJobId);
        if (!job) {
          console.log(
            `[JobService] Job not found in local repository: ${redisJobId}`,
          );
          console.log(
            `[JobService] Available jobs:`,
            this.jobRepository.findAll({}).jobs.map((j) => ({
              id: j.id,
              redis_job_id: (j as any).redis_job_id,
            })),
          );
          return;
        }
        console.log(
          `[JobService] Found job: id=${job.id}, watch_item_id=${job.watch_item_id}`,
        );

        if (status === "running") {
          // Обновляем статус на running и добавляем started_at
          this.jobRepository.update(job.id, {
            status: "running",
            started_at: r.started_at || new Date().toISOString(),
          });
          // Обновляем статус WatchItem
          if (job.watch_item_id) {
            const watchItem = await this.watchItemRepository.findOne({
              where: { id: job.watch_item_id },
            });
            await this.watchItemRepository.update(job.watch_item_id, {
              status: WatchItemStatus.RUNNING,
            });
            // Отправляем SSE событие с userId
            console.log(
              `[JobService] Emitting SSE: job running for watchItem=${job.watch_item_id}, userId=${watchItem?.user_id}`,
            );
            this.jobEventsService.emitJobStatusUpdate({
              jobId: job.id,
              watchItemId: job.watch_item_id,
              userId: watchItem?.user_id,
              status: "running",
            });
          }
        } else if (status === "done") {
          // Сохраняем полный результат парсинга
          const resultData = eventResult || r.result;
          this.jobRepository.update(job.id, {
            status: "done",
            attempt: (job.attempt || 0) + 1,
            duration_ms: resultData?.duration_ms ?? undefined,
            result: resultData
              ? {
                  price: resultData.price,
                  in_stock: resultData.in_stock,
                  duration_ms: resultData.duration_ms,
                  screenshot_size: resultData.screenshot_size,
                  error: resultData.error,
                  parsed_at: resultData.parsed_at,
                  product_name: resultData.product_name,
                }
              : undefined,
          });
          // Обновляем статус WatchItem обратно на active
          if (job.watch_item_id) {
            const watchItem = await this.watchItemRepository.findOne({
              where: { id: job.watch_item_id },
            });
            const updateData: any = {
              status: WatchItemStatus.ACTIVE,
              last_checked_at: new Date(),
            };
            if (resultData?.product_name) {
              updateData.product_name = resultData.product_name;
            }
            await this.watchItemRepository.update(
              job.watch_item_id,
              updateData,
            );
            // Сохраняем результат в price_history
            if (resultData) {
              await this.savePriceHistory(job.watch_item_id, resultData);
              // Отправляем SSE событие о новой записи в price_history
              console.log(
                `[JobService] Emitting SSE: price history update for watchItem=${job.watch_item_id}, userId=${watchItem?.user_id}`,
              );
              this.jobEventsService.emitPriceHistoryUpdate({
                watchItemId: job.watch_item_id,
                userId: watchItem?.user_id,
                price: resultData.price
                  ? parseFloat(
                      resultData.price
                        .match(/[\d\s]+/)?.[0]
                        ?.replace(/\s/g, "") || "0",
                    )
                  : undefined,
                inStock: resultData.in_stock ?? false,
                checkedAt: resultData.parsed_at
                  ? new Date(resultData.parsed_at)
                  : new Date(),
                productName: resultData.product_name,
              });
            }
            // Отправляем SSE событие о завершении job
            console.log(
              `[JobService] Emitting SSE: job done for watchItem=${job.watch_item_id}, userId=${watchItem?.user_id}`,
            );
            this.jobEventsService.emitJobStatusUpdate({
              jobId: job.id,
              watchItemId: job.watch_item_id,
              userId: watchItem?.user_id,
              status: "done",
              result: resultData,
            });
          }
        } else if (status === "failed") {
          const resultData = eventResult || r.result;
          this.jobRepository.update(job.id, {
            status: "failed",
            attempt: (job.attempt || 0) + 1,
            errorMessage: r.error ?? resultData?.error ?? "unknown error",
            result: resultData
              ? {
                  price: resultData.price,
                  in_stock: resultData.in_stock,
                  duration_ms: resultData.duration_ms,
                  error: resultData.error,
                  parsed_at: resultData.parsed_at,
                }
              : undefined,
          });
          // Обновляем статус WatchItem обратно на active даже при ошибке
          if (job.watch_item_id) {
            const watchItem = await this.watchItemRepository.findOne({
              where: { id: job.watch_item_id },
            });
            await this.watchItemRepository.update(job.watch_item_id, {
              status: WatchItemStatus.ACTIVE,
              last_checked_at: new Date(),
            });
            // Отправляем SSE событие об ошибке
            console.log(
              `[JobService] Emitting SSE: job failed for watchItem=${job.watch_item_id}, userId=${watchItem?.user_id}`,
            );
            this.jobEventsService.emitJobStatusUpdate({
              jobId: job.id,
              watchItemId: job.watch_item_id,
              userId: watchItem?.user_id,
              status: "failed",
              error: r.error ?? resultData?.error ?? "unknown error",
            });
          }
        }
      },
    );
  }

  async createScanJob(url: string, watch_item_id?: string, userId?: string) {
    const parsed = new URL(url);
    const domain = parsed.hostname;
    const localJobId = `job_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const job = {
      id: localJobId,
      type: "check",
      status: "pending",
      domain,
      watch_item_id: watch_item_id || null,
      attempt: 0,
      created_at: new Date().toISOString(),
    } as Job;

    // 1) save local job
    this.jobRepository.save(job);

    // 2) enqueue in Redis
    const payload = {
      localJobId,
      url,
      type: job.type,
      domain,
      watch_item_id: job.watch_item_id,
      userId,
    };
    const redisJobId = await this.queue.enqueue(payload);

    // 3) save mapping redisJobId -> local job
    this.jobRepository.update(localJobId, { redis_job_id: redisJobId });

    return { jobId: localJobId, queuedAs: redisJobId };
  }

  findAll(filters: FindJobsDto): { jobs: Job[]; total: number } {
    return this.jobRepository.findAll(filters as any);
  }

  findOne(id: string): Job {
    const job = this.jobRepository.findOne(id);
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return job;
  }

  retryJob(id: string) {
    const job = this.jobRepository.update(id, {
      status: "pending",
      attempt: 0,
      errorMessage: null,
    });
    if (!job) throw new NotFoundException(`Job ${id} not found`);
    return { message: `Job ${id} reset to pending` };
  }

  retryFailed(domain?: string) {
    const { jobs } = this.jobRepository.findAll({ status: "failed", domain });
    jobs.forEach((job) => {
      this.jobRepository.update(job.id, {
        status: "pending",
        attempt: 0,
        errorMessage: null,
      });
    });
    return { retried: jobs.length };
  }

  // Приватный метод для сохранения результатов в price_history
  private async savePriceHistory(
    watchItemId: string,
    resultData: any,
  ): Promise<void> {
    try {
      // Извлекаем числовое значение цены из строки (например, "1234 ₽" -> 1234)
      let priceValue: number | null = null;
      if (resultData.price) {
        const match = resultData.price.match(/[\d\s]+/);
        if (match) {
          priceValue = parseFloat(match[0].replace(/\s/g, ""));
        }
      }

      const priceHistory = this.priceHistoryRepository.create({
        watch_item_id: watchItemId,
        price: priceValue ?? undefined,
        currency: "RUB", // TODO: определять валюту из результата парсинга
        in_stock: resultData.in_stock ?? false,
        error_message: resultData.error ?? undefined,
        product_name: resultData.product_name ?? undefined,
        checked_at: resultData.parsed_at
          ? new Date(resultData.parsed_at)
          : new Date(),
      });
      await this.priceHistoryRepository.save(priceHistory);
    } catch (error) {
      console.error("Failed to save price history:", error);
    }
  }
}
