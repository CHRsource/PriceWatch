import { Module, OnModuleInit } from '@nestjs/common';
import { JobController } from './job.controller';
import { JobService } from './job.service';
import { JobRepository } from './repositories';

@Module({
  controllers: [JobController],
  providers: [JobService, JobRepository],
  exports: [JobService],
})
export class JobModule implements OnModuleInit {
  constructor(private readonly jobRepository: JobRepository) {}

  onModuleInit() {
    this.jobRepository.seedDefault();
    console.log('[JobModule] Seeded default mock jobs ✅');
  }
}
