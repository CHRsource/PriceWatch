import { Injectable, NotFoundException } from "@nestjs/common";
import { JobRepository } from "./repositories";
import { Job } from "./entities";
import { FindJobsDto } from "./dto";

@Injectable()
export class JobService {
  constructor(private readonly jobRepository: JobRepository) {}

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
