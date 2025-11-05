// Sources endpoints моки
import { http, HttpResponse } from "msw"

const API_URL = import.meta.env.VITE_API_URL || "/api/v1"

export const sourcesHandlers = [
  // GET /sources
  http.get(`${API_URL}/sources`, () => {
    return HttpResponse.json({
      domains: [
        {
          domain: "ozon.ru",
          has_llm_selectors: true,
          success_ratio_24h: 0.97,
          avg_latency_ms: 1500,
          status: "ok",
        },
        {
          domain: "wildberries.ru",
          has_llm_selectors: true,
          success_ratio_24h: 0.95,
          avg_latency_ms: 1800,
          status: "ok",
        },
      ],
    })
  }),

  // GET /sources/:domain
  http.get(`${API_URL}/sources/:domain`, ({ params }) => {
    const domainData = {
      "ozon.ru": {
        domain: "ozon.ru",
        price_selectors: ["span[data-test-id='price']", ".product-price"],
        availability_selectors: [".availability-text"],
        currency_hints: ["₽", "RUB"],
        selectors_source: "llm",
        llm_confidence: 0.95,
        last_updated: new Date().toISOString(),
      },
      "wildberries.ru": {
        domain: "wildberries.ru",
        price_selectors: [".price-block__final-price", "ins.price"],
        availability_selectors: [".order__button"],
        currency_hints: ["₽", "RUB"],
        selectors_source: "llm",
        llm_confidence: 0.93,
        last_updated: new Date().toISOString(),
      },
    }

    const data = domainData[params.domain as keyof typeof domainData]

    if (!data) {
      return HttpResponse.json(
        { error: { code: "not_found", message: "Domain not supported" } },
        { status: 404 }
      )
    }

    return HttpResponse.json(data)
  }),

  // POST /extractor/dry-run
  http.post(`${API_URL}/extractor/dry-run`, async ({ request }) => {
    const body = (await request.json()) as { url: string }

    // Симулируем задержку парсинга
    await new Promise((resolve) => setTimeout(resolve, 1500))

    return HttpResponse.json({
      domain: new URL(body.url).hostname,
      price: { value: 29990, currency: "RUB", raw: "29 990 ₽" },
      availability: "in_stock",
      selectors_used: { price: "#price", availability: ".instock" },
      selectors_source: "llm",
      llm_confidence: 0.95,
      snapshot_id: null,
    })
  }),

  // GET /health
  http.get(`${API_URL}/health`, () => {
    return HttpResponse.json({
      status: "ok",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(performance.now() / 1000),
    })
  }),

  // GET /health/ready
  http.get(`${API_URL}/health/ready`, () => {
    return HttpResponse.json({
      status: "ready",
      checks: {
        database: "ok",
        redis: "ok",
      },
      timestamp: new Date().toISOString(),
    })
  }),

  // GET /health/metrics (Prometheus format)
  http.get(`${API_URL}/health/metrics`, () => {
    const metrics = `# HELP app_info Application information
# TYPE app_info gauge
app_info{version="1.0.0"} 1

# HELP http_requests_total Total HTTP requests
# TYPE http_requests_total counter
http_requests_total 1234

# HELP http_request_duration_seconds HTTP request duration
# TYPE http_request_duration_seconds histogram
http_request_duration_seconds_bucket{le="0.1"} 100
http_request_duration_seconds_bucket{le="0.5"} 200
http_request_duration_seconds_bucket{le="1"} 250
http_request_duration_seconds_bucket{le="+Inf"} 300
http_request_duration_seconds_sum 150.5
http_request_duration_seconds_count 300
`
    return new HttpResponse(metrics, {
      headers: {
        "Content-Type": "text/plain; version=0.0.4",
      },
    })
  }),
]
