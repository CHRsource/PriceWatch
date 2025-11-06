import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  UseGuards,
  Request,
  Response,
  Query,
} from "@nestjs/common";
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from "@nestjs/swagger";
import { Response as ExpressResponse } from "express";
import { AuthService } from "./auth.service";
import {
  RegisterDto,
  LoginDto,
  RefreshTokenDto,
  PasswordResetRequestDto,
  PasswordResetDto,
} from "./dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";

@ApiTags("Authentication")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("register")
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: "Регистрация нового пользователя",
    description: "Создает нового пользователя с указанным email и паролем",
  })
  @ApiResponse({
    status: 201,
    description: "Пользователь успешно зарегистрирован",
    schema: {
      example: {
        user_id: "u_123",
        email: "user@example.com",
      },
    },
  })
  @ApiResponse({
    status: 409,
    description: "Пользователь с таким email уже существует",
    schema: {
      example: {
        error: {
          code: "conflict",
          message: "Пользователь с таким email уже существует",
        },
      },
    },
  })
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Вход в систему",
    description: "Аутентификация пользователя и получение JWT токенов",
  })
  @ApiQuery({
    name: "use_cookies",
    required: false,
    type: Boolean,
    description:
      "Если true, токены будут установлены в httpOnly cookies (рекомендуется для SSE)",
  })
  @ApiResponse({
    status: 200,
    description: "Успешная аутентификация",
    schema: {
      example: {
        access_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        refresh_token: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        token_type: "Bearer",
        expires_in_seconds: 3600,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Неверный email или пароль",
    schema: {
      example: {
        error: {
          code: "unauthorized",
          message: "Неверный email или пароль",
        },
      },
    },
  })
  async login(
    @Body() loginDto: LoginDto,
    @Query("use_cookies") useCookies?: string,
    @Response({ passthrough: true }) res?: ExpressResponse,
  ) {
    const tokens = await this.authService.login(loginDto);

    // Set cookies if requested (recommended for SSE)
    if (useCookies === "true" && res) {
      // Set access token cookie (1 hour)
      res.cookie("access_token", tokens.access_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 3600 * 1000, // 1 hour in milliseconds
      });

      // Set refresh token cookie (7 days)
      res.cookie("refresh_token", tokens.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 7 * 24 * 3600 * 1000, // 7 days in milliseconds
      });
    }

    return tokens;
  }

  @Post("refresh")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Обновление access token",
    description: "Получение нового access token используя refresh token",
  })
  @ApiResponse({
    status: 200,
    description: "Токен успешно обновлен",
    schema: {
      example: {
        access_token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
        refresh_token: "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
        token_type: "Bearer",
        expires_in_seconds: 3600,
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Недействительный или истекший refresh token",
  })
  async refresh(@Body() refreshTokenDto: RefreshTokenDto) {
    return this.authService.refreshToken(refreshTokenDto);
  }

  @Post("logout")
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth("JWT-auth")
  @ApiOperation({
    summary: "Выход из системы",
    description: "Инвалидирует текущий refresh token пользователя",
  })
  @ApiResponse({
    status: 200,
    description: "Успешный выход",
    schema: {
      example: {
        message: "Успешный выход",
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: "Не авторизован",
  })
  async logout(
    @Request() req: any,
    @Response({ passthrough: true }) res?: ExpressResponse,
  ) {
    // Clear cookies if they exist
    if (res) {
      res.clearCookie("access_token");
      res.clearCookie("refresh_token");
    }

    return this.authService.logout(req.user.userId);
  }

  @Post("password/reset-request")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Запрос на сброс пароля",
    description:
      "Отправляет код подтверждения на email для сброса пароля (если email существует)",
  })
  @ApiResponse({
    status: 204,
    description: "Запрос обработан (код отправлен, если email существует)",
  })
  @ApiResponse({
    status: 400,
    description: "Неверный формат email",
  })
  async requestPasswordReset(@Body() dto: PasswordResetRequestDto) {
    await this.authService.requestPasswordReset(dto.email);
    // Всегда возвращаем 204, не раскрывая существование email
  }

  @Post("password/reset")
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: "Сброс пароля",
    description: "Устанавливает новый пароль используя код из email",
  })
  @ApiResponse({
    status: 204,
    description: "Пароль успешно изменен",
  })
  @ApiResponse({
    status: 400,
    description: "Неверный email, код или код истек",
    schema: {
      example: {
        error: {
          code: "bad_request",
          message: "Неверный email или код",
        },
      },
    },
  })
  async resetPassword(@Body() passwordResetDto: PasswordResetDto) {
    await this.authService.resetPassword(passwordResetDto);
  }
}
