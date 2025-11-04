import { Injectable, NotFoundException } from "@nestjs/common";
import { AdminRepository } from "./repositories";
import { Domain } from "./entities";
import { UpdateSourceDto } from "./dto";

@Injectable()
export class AdminService {
  constructor(private readonly repo: AdminRepository) {}

  async getDomains() {
    const domains = await this.repo.getDomains();
    // mapping if needed (here domain entity matches response DTO)
    return { domains };
  }

  async disableDomain(domain: string, actor = "system") {
    const updated = await this.repo.updateDomain(domain, {
      status: "disabled",
    } as Partial<Domain>);
    if (!updated) throw new NotFoundException(`Domain ${domain} not found`);
    await this.repo.addAudit({
      actor,
      action: `disabled domain ${domain}`,
      meta: { domain },
    });
  }

  async getQueues() {
    const queues = await this.repo.getQueues();
    return { queues };
  }

  async updateSource(domain: string, dto: UpdateSourceDto, actor = "system") {
    const d = await this.repo.findByDomain(domain);
    if (!d) throw new NotFoundException(`Domain ${domain} not found`);
    // demo: store selectors in last_error (in real app — separate table)
    const updated = await this.repo.updateDomain(domain, {
      last_error: `selectors:${JSON.stringify(dto)}`,
    } as Partial<Domain>);
    await this.repo.addAudit({
      actor,
      action: `update_source ${domain}`,
      meta: dto,
    });
    return updated;
  }

  async getAudit(limit?: number) {
    const entries = await this.repo.getAudit(limit ?? 100);
    return { entries };
  }
}
