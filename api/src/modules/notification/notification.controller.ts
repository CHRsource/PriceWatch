import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Query,
  UseGuards,
  Request,
  HttpCode,
} from "@nestjs/common";
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiQuery,
} from "@nestjs/swagger";
import { NotificationService } from "./notification.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ApiTokenGuard } from "../../common/guards/api-token.guard";
import { Public } from "../../common/decorators";
import {
  NotificationPreferencesDto,
  UpdatePreferencesDto,
  VerifyEmailDto,
  ConfirmEmailDto,
  TelegramLinkDto,
  TelegramLinkRequestResponseDto,
  TelegramLinkResponseDto,
} from "./dto";
import { NotificationChannel, NotificationStatus } from "./entities";

@ApiTags("Notifications")
@Controller("notifications")
@UseGuards(JwtAuthGuard)
@ApiBearerAuth("JWT-auth")
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  @ApiOperation({ summary: "Получить список уведомлений" })
  @ApiQuery({
    name: "status",
    required: false,
    enum: NotificationStatus,
    description: "Фильтр по статусу",
  })
  @ApiQuery({
    name: "channel",
    required: false,
    enum: NotificationChannel,
    description: "Фильтр по каналу",
  })
  @ApiQuery({
    name: "watch_item_id",
    required: false,
    type: String,
    description: "Фильтр по ID наблюдения",
  })
  @ApiQuery({
    name: "limit",
    required: false,
    type: Number,
    description: "Количество записей",
  })
  @ApiQuery({
    name: "offset",
    required: false,
    type: Number,
    description: "Смещение",
  })
  @ApiResponse({
    status: 200,
    description: "Список уведомлений",
    schema: {
      type: "object",
      properties: {
        notifications: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string", example: "n_456" },
              watch_item_id: { type: "string", example: "wi_123" },
              channel: { type: "string", example: "email" },
              status: { type: "string", example: "sent" },
              subject: { type: "string", example: "Цена ниже 27 990 ₽" },
              created_at: {
                type: "string",
                example: "2025-10-01T08:01:00Z",
              },
              sent_at: { type: "string", example: "2025-10-01T08:01:30Z" },
            },
          },
        },
        total: { type: "number", example: 3 },
      },
    },
  })
  async findAll(
    @Request() req: any,
    @Query("status") status?: NotificationStatus,
    @Query("channel") channel?: NotificationChannel,
    @Query("watch_item_id") watchItemId?: string,
    @Query("limit") limit?: number,
    @Query("offset") offset?: number,
  ) {
    return this.notificationService.findAll(req.user.userId, {
      status,
      channel,
      watch_item_id: watchItemId,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get("prefs")
  @ApiOperation({ summary: "Получить настройки уведомлений" })
  @ApiResponse({
    status: 200,
    description: "Настройки уведомлений",
    type: NotificationPreferencesDto,
  })
  async getPreferences(@Request() req: any) {
    return this.notificationService.getPreferences(req.user.userId);
  }

  @Patch("prefs")
  @ApiOperation({ summary: "Обновить настройки уведомлений" })
  @ApiResponse({
    status: 200,
    description: "Обновленные настройки",
    type: NotificationPreferencesDto,
  })
  async updatePreferences(
    @Request() req: any,
    @Body() dto: UpdatePreferencesDto,
  ) {
    return this.notificationService.updatePreferences(req.user.userId, dto);
  }

  @Post("test")
  @HttpCode(202)
  @ApiOperation({ summary: "Отправить тестовое уведомление" })
  @ApiResponse({
    status: 202,
    description: "Тестовое уведомление поставлено в очередь",
    schema: {
      type: "object",
      properties: {
        message: { type: "string", example: "Test notifications queued" },
        channels: {
          type: "array",
          items: { type: "string" },
          example: ["email"],
        },
      },
    },
  })
  async sendTest(@Request() req: any) {
    return this.notificationService.sendTest(req.user.userId);
  }

  @Post("telegram/test")
  @HttpCode(200)
  @ApiOperation({ summary: "Отправить тестовое уведомление в Telegram" })
  @ApiResponse({
    status: 200,
    description: "Тестовое уведомление отправлено в Telegram",
    schema: {
      type: "object",
      properties: {
        message: {
          type: "string",
          example: "Test notification sent to Telegram successfully",
        },
        channel: { type: "string", example: "telegram" },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: "Telegram не привязан или не верифицирован",
  })
  @ApiResponse({
    status: 404,
    description: "Настройки уведомлений не найдены",
  })
  async sendTestTelegram(@Request() req: any) {
    return this.notificationService.sendTestTelegram(req.user.userId);
  }

  @Post("email/verify")
  @HttpCode(204)
  @ApiOperation({ summary: "Отправить код подтверждения email" })
  @ApiResponse({
    status: 204,
    description: "Код отправлен на email",
  })
  async verifyEmail(@Request() req: any, @Body() dto: VerifyEmailDto) {
    await this.notificationService.verifyEmail(req.user.userId, dto.email);
  }

  @Post("email/confirm")
  @HttpCode(204)
  @ApiOperation({ summary: "Подтвердить email кодом" })
  @ApiResponse({
    status: 204,
    description: "Email подтвержден",
  })
  @ApiResponse({
    status: 400,
    description: "Неверный или истекший код",
  })
  async confirmEmail(@Request() req: any, @Body() dto: ConfirmEmailDto) {
    await this.notificationService.confirmEmail(
      req.user.userId,
      dto.email,
      dto.code,
    );
  }

  @Post("telegram/link-request")
  @ApiOperation({ summary: "Сгенерировать deep link для подключения Telegram" })
  @ApiResponse({
    status: 200,
    description: "Deep link создан",
    type: TelegramLinkRequestResponseDto,
  })
  async telegramLinkRequest(@Request() req: any) {
    return this.notificationService.generateTelegramLinkRequest(
      req.user.userId,
    );
  }

  @Public()
  @Post("telegram/link")
  @UseGuards(ApiTokenGuard)
  @HttpCode(200)
  @ApiOperation({ summary: "Привязать или отвязать Telegram аккаунт" })
  @ApiBearerAuth("API-Token")
  @ApiResponse({
    status: 200,
    description: "Telegram привязан/отвязан",
    type: TelegramLinkResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: "Токен не найден",
  })
  @ApiResponse({
    status: 409,
    description: "Чат уже привязан к другому пользователю",
  })
  async telegramLink(@Body() dto: TelegramLinkDto) {
    return this.notificationService.linkTelegram(
      dto.token,
      dto.chatId,
      dto.username,
      dto.unlink,
    );
  }
}
