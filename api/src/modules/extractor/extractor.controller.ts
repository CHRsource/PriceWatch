// src/modules/extractor/extractor.controller.ts
import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ExtractorService } from "./extractor.service";
import { DryRunResponseDto } from "./dto/dry-run-response.dto";
import { DryRunDto } from "./dto/dry-run.dto";

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    email: string;
  };
}

@ApiTags("extractor")
@Controller("extractor")
@ApiBearerAuth("JWT-auth")
@UseGuards(JwtAuthGuard)
export class ExtractorController {
  constructor(private readonly extractorService: ExtractorService) {}

  @Post("dry-run")
  @ApiOperation({
    summary: "Тестовый парсинг страницы",
    description:
      "Выполняет тестовый парсинг с использованием Python LLM сервиса. Работает только для ozon.ru и wildberries.ru. Может возвращать fallback данные при таймаутах.",
  })
  @ApiResponse({
    status: 200,
    description: "Успешный парсинг или fallback данные",
    type: DryRunResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: "Неверный URL или неподдерживаемый домен",
  })
  @ApiResponse({
    status: 500,
    description: "Внутренняя ошибка сервера",
  })
  async dryRun(
    @Body() dryRunDto: DryRunDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<DryRunResponseDto> {
    try {
      return await this.extractorService.dryRun(dryRunDto, req.user.id);
    } catch (error) {
      // Более информативные сообщения об ошибках
      let statusCode = HttpStatus.BAD_REQUEST;
      let message = error.message;

      if (error.message.includes("not available")) {
        statusCode = HttpStatus.SERVICE_UNAVAILABLE;
        message =
          "Python extractor service is not running. Please start the Python service.";
      } else if (error.message.includes("timeout")) {
        statusCode = HttpStatus.REQUEST_TIMEOUT;
        message =
          "Request timeout. The website might be slow or blocking our requests.";
      }

      throw new HttpException(message, statusCode);
    }
  }
}
