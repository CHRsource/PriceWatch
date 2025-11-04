import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Domain, Audit } from "../entities";
import { QueueResponseDto } from "../dto";

// mock queues (kept in-memory for now)
const MOCK_QUEUES: QueueResponseDto[] = [
  { name: "queue.check", ready: 12, in_progress: 3, failed_1h: 4 },
  { name: "queue.notify", ready: 5, in_progress: 1, failed_1h: 0 },
];

// mock domains — will be inserted via seedDefault()
const MOCK_DOMAINS: Partial<Domain>[] = [
  {
    domain: "shop.example",
    status: "ok",
    error_rate_1h: 0.02,
    avg_latency_ms: 1200,
    backoff_level: 0,
  },
  {
    domain: "store.example",
    status: "throttled",
    error_rate_1h: 0.25,
    avg_latency_ms: 3500,
    last_error: "HTTP 429",
    backoff_level: 2,
  },
];

@Injectable()
export class AdminRepository {
  constructor(
    @InjectRepository(Domain) private readonly domainRepo: Repository<Domain>,
    @InjectRepository(Audit) private readonly auditRepo: Repository<Audit>,
  ) {}

  // seed default demo data (call from module.onModuleInit)
  async seedDefault(): Promise<void> {
    const count = await this.domainRepo.count();
    if (count === 0) {
      const entities = MOCK_DOMAINS.map((d) =>
        this.domainRepo.create(d as Domain),
      );
      await this.domainRepo.save(entities);
    }
    const auditCount = await this.auditRepo.count();
    if (auditCount === 0) {
      await this.auditRepo.save(
        this.auditRepo.create({
          actor: "system",
          action: "seed_default",
          meta: {},
        }),
      );
    }
  }

  // domains
  async getDomains(): Promise<Domain[]> {
    return this.domainRepo.find();
  }

  async findByDomain(domain: string): Promise<Domain | null> {
    return this.domainRepo.findOne({ where: { domain } });
  }

  async updateDomain(
    domain: string,
    partial: Partial<Domain>,
  ): Promise<Domain | undefined> {
    const d = await this.findByDomain(domain);
    if (!d) return undefined;
    Object.assign(d, partial);
    return this.domainRepo.save(d);
  }

  // queues (in-memory for now)
  async getQueues(): Promise<QueueResponseDto[]> {
    return MOCK_QUEUES;
  }

  // audit
  async addAudit(entry: Partial<Audit>): Promise<Audit> {
    const e = this.auditRepo.create(entry as Audit);
    return this.auditRepo.save(e);
  }

  async getAudit(limit = 100): Promise<Audit[]> {
    return this.auditRepo.find({ order: { timestamp: "DESC" }, take: limit });
  }
}
