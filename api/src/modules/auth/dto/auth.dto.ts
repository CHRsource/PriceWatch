import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

export class RegisterDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: "Пароль (минимум 8 символов)",
    example: "strong_password",
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  password: string;

  @ApiProperty({
    description: "Часовой пояс пользователя (IANA формат)",
    example: "Europe/Moscow",
    default: "Europe/Moscow",
    required: false,
  })
  @IsOptional()
  @IsString()
  timezone?: string;
}

export class LoginDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: "Пароль",
    example: "strong_password",
  })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class RefreshTokenDto {
  @ApiProperty({
    description: "Refresh token",
    example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  })
  @IsString()
  @IsNotEmpty()
  refresh_token: string;
}

export class ResetPasswordRequestDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  email: string;
}

export class ResetPasswordDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  email: string;

  @ApiProperty({
    description: "Код подтверждения из email",
    example: "123456",
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({
    description: "Новый пароль",
    example: "new_strong_password",
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  new_password: string;
}

export class RegisterResponseDto {
  @ApiProperty({ description: "ID пользователя" })
  user_id: string;

  @ApiProperty({ description: "Email пользователя" })
  email: string;
}

export class TokenResponseDto {
  @ApiProperty({ description: "Access токен (JWT)" })
  access_token: string;

  @ApiProperty({ description: "Refresh токен (JWT)" })
  refresh_token: string;

  @ApiProperty({ description: "Тип токена", example: "Bearer" })
  token_type: string;

  @ApiProperty({
    description: "Время жизни access токена в секундах",
    example: 3600,
  })
  expires_in_seconds: number;
}
