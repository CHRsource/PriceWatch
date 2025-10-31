import { Injectable, NotFoundException } from "@nestjs/common";
import { SourceDomain, SourceDetail } from "./entities/source.entity";
import { SourceRepository } from "./repositories/source.repository";

@Injectable()
export class SourceService {
  constructor(private readonly sourceRepository: SourceRepository) {}

  async findAll(): Promise<SourceDomain[]> {
    return this.sourceRepository.findAll();
  }

  async findOne(domain: string): Promise<SourceDetail> {
    const key = decodeURIComponent(domain).toLowerCase();

    // Пытаемся найти точное совпадение
    let source = this.sourceRepository.findByDomain(key);

    // Если не нашли и домен без точки - ищем по базовому имени
    // Например: "ozon" -> найдет "ozon.ru"
    if (!source && key.indexOf(".") === -1) {
      source = this.sourceRepository.findByBaseDomain(key);
    }

    if (!source) {
      throw new NotFoundException(`Domain ${domain} not found`);
    }

    return this.mapToSourceDetail(source);
  }

  /**
   * Преобразует SourceDomain в SourceDetail
   * Добавляет метаданные (last_updated) и убирает лишние поля
   */
  private mapToSourceDetail(source: SourceDomain): SourceDetail {
    return {
      domain: source.domain,
      price_selectors: source.price_selectors,
      availability_selectors: source.availability_selectors,
      currency_hints: source.currency_hints,
      selectors_source: source.selectors_source,
      llm_confidence: source.llm_confidence,
      last_updated: new Date().toISOString(),
    };
  }
}
