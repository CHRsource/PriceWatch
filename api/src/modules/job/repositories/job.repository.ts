import { Injectable } from "@nestjs/common";
import { Job } from "../entities";

const MOCK_JOBS: Job[] = [
  {
    id: "job_1",
    type: "check",
    status: "running",
    domain: "shop.example",
    watch_item_id: "wi_001",
    attempt: 1,
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    duration_ms: 200,
    errorMessage: null,
  },
  {
    id: "job_2",
    type: "notify",
    status: "failed",
    domain: "store.example",
    watch_item_id: "wi_002",
    attempt: 3,
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    duration_ms: 1200,
    errorMessage: "Timeout while sending notification",
  },
  {
    id: "job_3",
    type: "housekeeping",
    status: "done",
    domain: "shop.example",
    watch_item_id: "wi_003",
    attempt: 1,
    created_at: new Date().toISOString(),
    started_at: new Date().toISOString(),
    duration_ms: 890,
    errorMessage: null,
  },
];

@Injectable()
export class JobRepository {
  private jobs: Job[] = [];

  findAll(filters: Partial<Job> = {}): { jobs: Job[]; total: number } {
    let results = [...this.jobs];
    if (filters.status)
      results = results.filter((j) => j.status === filters.status);
    if (filters.domain)
      results = results.filter((j) => j.domain === filters.domain);
    if (filters.type) results = results.filter((j) => j.type === filters.type);
    if (filters.watch_item_id)
      results = results.filter(
        (j) => j.watch_item_id === filters.watch_item_id,
      );
    return { jobs: results, total: results.length };
  }

  findOne(id: string): Job | undefined {
    return this.jobs.find((job) => job.id === id);
  }

  save(job: Job & { redis_job_id?: string }): Job {
    this.jobs.push(job);
    return job;
  }

  update(
    id: string,
    partial: Partial<Job & { redis_job_id?: string }>,
  ): Job | undefined {
    const job = this.findOne(id);
    if (!job) return undefined;
    Object.assign(job, partial);
    return job;
  }

  seed(jobs: Job[]): void {
    this.jobs = [...jobs];
  }

  seedDefault(): void {
    this.seed(MOCK_JOBS);
  }
}
