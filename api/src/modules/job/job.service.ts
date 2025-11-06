import { Injectable, NotFoundException, OnModuleInit } from "@nestjs/common";
import { JobRepository } from "./repositories";
import { Job } from "./entities";
import { FindJobsDto } from "./dto";
import { JobQueueService } from "./job-queue.service";

@Injectable()
export class JobService implements OnModuleInit {
  constructor(
    private readonly jobRepository: JobRepository,
    private readonly queue: JobQueueService,
  ) {}

  async onModuleInit() {
    // подписываемся на события от воркера
    await this.queue.subscribe(async ({ redisJobId, status }) => {
      const r = await this.queue.getJobByRedisId(redisJobId);
      if (!r) return;
      // Здесь предполагаем, что ты сохраняешь связь redisJobId <-> local job id
      // Если ты сохранил redis_job_id в JobRepository, ищем job по redis_job_id:
      const job = this.jobRepository
        .findAll({})
        .jobs.find((j) => (j as any).redis_job_id === redisJobId);
      if (!job) return;
      if (status === "done") {
        this.jobRepository.update(job.id, {
          status: "done",
          attempt: (job.attempt || 0) + 1,
          duration_ms: r.result?.duration_ms ?? undefined,
          // при необходимости сохранить full result:
          // result: r.result
        });
      } else if (status === "failed") {
        this.jobRepository.update(job.id, {
          status: "failed",
          attempt: (job.attempt || 0) + 1,
          errorMessage: r.error ?? "unknown error",
        });
      }
    });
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
}
