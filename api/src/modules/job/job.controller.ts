import {
  Controller,
  Get,
  Param,
  Query,
  Post,
  ValidationPipe,
  HttpCode,
} from "@nestjs/common";
import { ApiTags, ApiQuery, ApiResponse, ApiOperation } from "@nestjs/swagger";
import { JobService } from "./job.service";
import { Job } from "./entities";
import { FindJobsDto } from "./dto";
@ApiTags("Jobs")
@Controller("jobs")
export class JobController {
  constructor(private readonly jobService: JobService) {}

  @Get()
  @ApiOperation({ summary: "Получить список заданий" })
  @ApiQuery({
    name: "status",
    required: false,
    enum: ["pending", "running", "failed", "done"],
  })
  @ApiQuery({ name: "domain", required: false, type: String })
  @ApiQuery({ name: "watch_item_id", required: false, type: String })
  @ApiQuery({
    name: "type",
    required: false,
    enum: ["check", "notify", "housekeeping"],
  })
  @ApiQuery({ name: "limit", required: false, type: Number })
  @ApiQuery({ name: "offset", required: false, type: Number })
  @ApiResponse({
    status: 200,
    description: "Успешно возвращён список заданий",
    schema: {
      example: {
        jobs: [
          {
            id: "job_123",
            type: "check",
            status: "running",
            domain: "shop.example",
            watch_item_id: "wi_123",
            attempt: 2,
            created_at: "2025-10-01T07:59:00Z",
            started_at: "2025-10-01T08:00:00Z",
            duration_ms: 1340,
          },
        ],
        total: 12,
      },
    },
  })
  async findAll(
    @Query(new ValidationPipe({ transform: true })) filters: FindJobsDto,
  ) {
    return this.jobService.findAll(filters);
  }

  @Get(":id")
  @ApiOperation({
    summary: "Получить детали задания по ID",
    description:
      "Возвращает полную информацию о задании включая результаты парсинга (если задание выполнено)",
  })
  @ApiResponse({
    status: 200,
    description: "Информация о задании с результатами парсинга",
    schema: {
      example: {
        id: "job_123",
        type: "check",
        status: "done",
        domain: "ozon.ru",
        watch_item_id: "wi_123",
        attempt: 1,
        created_at: "2025-10-01T07:59:00Z",
        started_at: "2025-10-01T08:00:00Z",
        duration_ms: 3500,
        result: {
          price: "1234 ₽",
          availability: true,
          duration_ms: 3500,
          screenshot_size: 125000,
          parsed_at: "2025-10-01T08:00:30Z",
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: "Задание не найдено" })
  async findOne(@Param("id") id: string): Promise<Job> {
    return this.jobService.findOne(id);
  }

  @Post(":id/retry")
  @ApiOperation({ summary: "Повторить выполнение задания (админ)" })
  @ApiResponse({
    status: 201,
    description: "Задание сброшено в статус pending",
    schema: { example: { message: "Job job_1 reset to pending" } },
  })
  @HttpCode(201)
  async retry(@Param("id") id: string) {
    return this.jobService.retryJob(id);
  }

  @Post("retry-failed")
  @ApiOperation({ summary: "Массово повторить все упавшие задания (админ)" })
  @ApiQuery({ name: "domain", required: false, type: String })
  @ApiResponse({
    status: 201,
    description: "Количество перезапущенных заданий",
    schema: { example: { retried: 5 } },
  })
  @HttpCode(201)
  async retryFailed(@Query("domain") domain?: string) {
    return this.jobService.retryFailed(domain);
  }
}
