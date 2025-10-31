import { Injectable } from "@nestjs/common";
import { SUPPORTED_DOMAINS, SourceDomain } from "../entities/source.entity";

@Injectable()
export class SourceRepository {
  private readonly domains: SourceDomain[] = SUPPORTED_DOMAINS;

  findAll(): SourceDomain[] {
    return this.domains;
  }

  findByDomain(domain: string): SourceDomain | undefined {
    return this.domains.find((d) => d.domain.toLowerCase() === domain);
  }

  findByBaseDomain(baseDomain: string): SourceDomain | undefined {
    return this.domains.find(
      (d) => d.domain.split(".")[0].toLowerCase() === baseDomain,
    );
  }
}
