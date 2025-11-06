import { ApiProperty } from "@nestjs/swagger";

export class Job {
  @ApiProperty({
    example: "job_123",
    description: "Уникальный идентификатор задания",
  })
  id: string;

  @ApiProperty({
    example: "check",
    enum: ["check", "notify", "housekeeping"],
    description: "Тип задания",
  })
  type: "check" | "notify" | "housekeeping";

  @ApiProperty({
    example: "pending",
    enum: ["pending", "running", "failed", "done"],
    description: "Текущий статус задания",
  })
  status: "pending" | "running" | "failed" | "done";

  @ApiProperty({
    example: "shop.example",
    description: "Домен, к которому относится задание",
  })
  domain: string;

  @ApiProperty({
    example: "wi_123",
    description: "ID связанного элемента наблюдения",
  })
  watch_item_id: string;

  @ApiProperty({ example: 2, description: "Количество попыток выполнения" })
  attempt: number;

  @ApiProperty({
    example: "2025-10-01T07:59:00Z",
    description: "Дата создания задания",
  })
  created_at: string;

  @ApiProperty({
    example: "2025-10-01T08:00:00Z",
    description: "Время начала выполнения задания",
  })
  started_at?: string;

  @ApiProperty({
    example: 1340,
    description: "Продолжительность выполнения (мс)",
  })
  duration_ms?: number;

  @ApiProperty({
    example: "Timeout error during request",
    description: "Сообщение об ошибке, если задание завершилось неудачно",
    required: false,
  })
  errorMessage?: string | null;

  @ApiProperty({
    example: {
      price: "1234 ₽",
      in_stock: true,
      duration_ms: 3500,
      screenshot_size: 125000,
      parsed_at: "2025-10-01T08:00:30Z",
    },
    description: "Результат парсинга",
    required: false,
  })
  result?: {
    price?: string | null;
    in_stock?: boolean | null;
    duration_ms?: number;
    screenshot_size?: number;
    error?: string | null;
    parsed_at?: string;
    product_name?: string | null;
  };

  redis_job_id?: string;
}
