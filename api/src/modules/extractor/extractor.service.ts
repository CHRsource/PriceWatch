// src/modules/extractor/extractor.service.ts
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  DryRunResponseDto,
  PriceDataDto,
  SelectorsUsedDto,
} from "./dto/dry-run-response.dto";
import { DryRunRequest } from "./extractor.types";
import { Snapshot } from "./entities/snapshot.entity";
import {
  LlmClientService,
  PythonExtractorResponse,
} from "./llm-client/llm-client.service";

@Injectable()
export class ExtractorService {
  private readonly logger = new Logger(ExtractorService.name);
  private readonly supportedDomains = ["ozon.ru", "wildberries.ru"];

  constructor(
    @InjectRepository(Snapshot)
    private readonly snapshotRepository: Repository<Snapshot>,
    private readonly llmClientService: LlmClientService,
  ) {}

  private extractDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      throw new Error(`Invalid URL: ${url}`);
    }
  }

  private isSupportedDomain(domain: string): boolean {
    return this.supportedDomains.some((supported) =>
      domain.includes(supported),
    );
  }

  private createFallbackResponse(
    domain: string,
    errorMessage: string,
  ): DryRunResponseDto {
    const response = new DryRunResponseDto();
    response.domain = domain;

    // Fallback цена
    const priceData = new PriceDataDto();
    priceData.value = 0;
    priceData.currency = "RUB";
    priceData.raw = "Not available";
    response.price = priceData;

    response.availability = "unknown";

    // Fallback селекторы
    const selectors = new SelectorsUsedDto();
    selectors.price = "fallback";
    selectors.availability = "fallback";
    response.selectors_used = selectors;

    response.selectors_source = "fallback";
    response.llm_confidence = 0.1;
    response.snapshot_id = null;

    this.logger.warn(
      `Using fallback response for ${domain} due to: ${errorMessage}`,
    );
    return response;
  }

  private adaptPythonResponse(
    pythonResponse: PythonExtractorResponse,
  ): DryRunResponseDto {
    const response = new DryRunResponseDto();
    response.domain = pythonResponse.domain;

    // Адаптируем цену
    const priceData = new PriceDataDto();
    if (pythonResponse.price) {
      priceData.value = pythonResponse.price.value;
      priceData.currency = pythonResponse.price.currency;
      priceData.raw = pythonResponse.price.raw;
    } else {
      priceData.value = 0;
      priceData.currency = "RUB";
      priceData.raw = "Not found";
    }
    response.price = priceData;

    // Адаптируем availability
    response.availability = pythonResponse.availability || "unknown";

    // Адаптируем селекторы
    const selectors = new SelectorsUsedDto();
    selectors.price = pythonResponse.selectors_used.price;
    selectors.availability = pythonResponse.selectors_used.availability;
    response.selectors_used = selectors;

    response.selectors_source = pythonResponse.selectors_source;
    response.llm_confidence = pythonResponse.llm_confidence;
    response.snapshot_id = pythonResponse.snapshot_id;

    return response;
  }

  async dryRun(
    request: DryRunRequest,
    userId?: string,
  ): Promise<DryRunResponseDto> {
    const { url, save_snapshot = false } = request;
    const domain = this.extractDomain(url);

    this.logger.log(`Starting dry run for URL: ${url}`);

    // Проверяем поддержку домена
    if (!this.isSupportedDomain(domain)) {
      throw new Error(
        `Domain ${domain} is not supported. Supported domains: ${this.supportedDomains.join(", ")}`,
      );
    }

    try {
      // Вызываем Python сервис
      const pythonResponse = await this.llmClientService.dryRun(request);

      // Сохраняем снапшот если требуется
      let snapshotId: string | null = null;
      if (save_snapshot && userId) {
        try {
          const snapshot = this.snapshotRepository.create({
            url,
            html_content: "HTML content from Python service",
            extracted_data: {
              price: pythonResponse.price,
              availability: pythonResponse.availability,
              python_response: pythonResponse,
            },
            user_id: userId,
            is_dry_run: true,
          });

          const savedSnapshot = await this.snapshotRepository.save(snapshot);
          snapshotId = savedSnapshot.id;
          pythonResponse.snapshot_id = snapshotId;
        } catch (snapshotError) {
          this.logger.warn(`Failed to save snapshot: ${snapshotError.message}`);
          // Продолжаем без снапшота
        }
      }

      // Адаптируем ответ под нашу DTO
      return this.adaptPythonResponse(pythonResponse);
    } catch (error) {
      this.logger.error(`Dry run failed for ${url}: ${error.message}`);

      // Для таймаутов возвращаем fallback ответ вместо ошибки
      if (
        error.message.includes("timeout") ||
        error.message.includes("Timeout")
      ) {
        return this.createFallbackResponse(domain, error.message);
      }

      throw error;
    }
  }
}
