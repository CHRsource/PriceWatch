export interface SourceDomain {
    domain: string;
    has_llm_selectors: boolean;
    success_ratio_24h: number;  // 0..1
    avg_latency_ms: number;
    status: 'ok' | 'throttled' | 'disabled';
  }
  
  export interface SourceDetail {
    domain: string;
    price_selectors: string[];
    availability_selectors: string[];
    currency_hints: string[];
    selectors_source: 'llm' | 'manual';
    llm_confidence: number;
    last_updated: string;  // ISO date string
  }
  
  // Стартовые домены
  export const SUPPORTED_DOMAINS: SourceDomain[] = [
    {
      domain: 'ozon.ru',
      has_llm_selectors: true,
      success_ratio_24h: 0.97,
      avg_latency_ms: 1500,
      status: 'ok',
    },
    {
      domain: 'wildberries.ru',
      has_llm_selectors: true,
      success_ratio_24h: 0.95,
      avg_latency_ms: 1800,
      status: 'ok',
    },
  ];
  