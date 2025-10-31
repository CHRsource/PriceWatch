export interface DryRunRequest {
  url: string;
  save_snapshot?: boolean;
}

export interface LLMResponse {
  selectors: {
    price: string;
    availability: string;
  };
  confidence: number;
}

export type SupportedDomain = "ozon.ru" | "wildberries.ru";
