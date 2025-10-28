import { Injectable, NotFoundException } from "@nestjs/common";
import {
  SUPPORTED_DOMAINS,
  SourceDomain,
  SourceDetail,
} from "./entities/source.entity";

@Injectable()
export class SourceService {
  private domains: SourceDomain[] = SUPPORTED_DOMAINS;

  async findAll(): Promise<SourceDomain[]> {
    return this.domains;
  }

  async findOne(domain: string): Promise<SourceDetail> {
    const key = decodeURIComponent(domain).toLowerCase();
    const source = this.domains.find((d) => d.domain.toLowerCase() === key);
    if (!source) throw new NotFoundException(`Domain ${domain} not found`);

    // Возвращаем фиктивные селекторы для примера
    return {
      domain: source.domain,
      price_selectors: ["#price", ".product-price"],
      availability_selectors: [".instock", ".availability"],
      currency_hints: ["₽", "RUB"],
      selectors_source: "llm",
      llm_confidence: 0.95,
      last_updated: new Date().toISOString(),
    };
  }
}
