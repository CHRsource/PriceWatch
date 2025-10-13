import { ApiProperty } from "@nestjs/swagger";
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MinLength,
  IsOptional,
} from "class-validator";

export class RegisterDto {
  @ApiProperty({
    description: "Email пользователя",
    example: "user@example.com",
  })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({
    description: "Пароль (минимум 8 символов)",
    example: "strong_password",
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @IsNotEmpty()
  password: string;

  @ApiProperty({
    description: "Часовой пояс пользователя (IANA формат)",
    example: "Europe/Moscow",
    default: "Europe/Moscow",
    required: false,
  })
  @IsString()
  @IsOptional()
  timezone?: string;
}
