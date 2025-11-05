import { registerAs } from "@nestjs/config";

export default registerAs("app", () => ({
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "3000", 10),
  apiPrefix: process.env.API_PREFIX || "api/v1",
  supportedDomains: process.env.SUPPORTED_DOMAINS
    ? process.env.SUPPORTED_DOMAINS.split(",").map((d) => d.trim())
    : ["ozon.ru", "wildberries.ru"],
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || "http://localhost:8000",
}));
