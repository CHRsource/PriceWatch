// src/modules/extractor/llm-client/llm-client.service.ts
import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { HttpService } from "@nestjs/axios";
import { firstValueFrom } from "rxjs";
import { DryRunRequest } from "../extractor.types";

export interface PythonExtractorResponse {
  domain: string;
  price: {
    value: number;
    currency: string;
    raw: string;
  } | null;
  availability: string | null;
  selectors_used: {
    price: string;
    availability: string;
  };
  selectors_source: string;
  llm_confidence: number;
  snapshot_id: string | null;
}

interface PythonExtractorError {
  detail?: string;
}

@Injectable()
export class LlmClientService {
  private readonly logger = new Logger(LlmClientService.name);
  private readonly pythonServiceUrl: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {
    this.pythonServiceUrl = this.configService.get<string>(
      "app.pythonServiceUrl",
      "http://localhost:8000",
    );
  }

  async dryRun(request: DryRunRequest): Promise<PythonExtractorResponse> {
    try {
      this.logger.log(`Calling Python extractor for: ${request.url}`);

      const response = await firstValueFrom(
        this.httpService.post<PythonExtractorResponse>(
          `${this.pythonServiceUrl}/dry-run`,
          {
            url: request.url,
            save_snapshot: request.save_snapshot,
          },
          {
            timeout: 60000, // Увеличиваем таймаут до 60 секунд
          },
        ),
      );

      this.logger.log(`Successfully extracted data from: ${request.url}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Python extractor failed for ${request.url}: ${error.message}`,
      );

      // Анализируем тип ошибки
      if (error.response?.data) {
        const errorData = error.response.data as PythonExtractorError;
        const errorMessage =
          errorData.detail || "Unknown error from Python service";

        if (
          errorMessage.includes("Timeout") ||
          errorMessage.includes("timeout")
        ) {
          throw new Error(`Page loading timeout: ${errorMessage}`);
        } else if (errorMessage.includes("not supported")) {
          throw new Error(`Domain not supported: ${errorMessage}`);
        } else {
          throw new Error(`Extraction error: ${errorMessage}`);
        }
      } else if (error.code === "ECONNREFUSED") {
        throw new Error(
          "Python extractor service is not available. Make sure it's running on localhost:8000",
        );
      } else if (error.code === "ETIMEDOUT") {
        throw new Error(
          "Python extractor service timeout. The service might be overloaded",
        );
      } else {
        throw new Error(`Extraction failed: ${error.message}`);
      }
    }
  }
}
