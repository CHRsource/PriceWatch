import { ApiProperty } from "@nestjs/swagger";
import { IsString, IsNotEmpty, IsOptional, IsBoolean } from "class-validator";

export class TelegramLinkDto {
  @ApiProperty({
    description: "Link token from deep link",
    example: "abc123xyz456",
  })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({
    description: "Telegram chat ID",
    example: "123456789",
  })
  @IsString()
  @IsNotEmpty()
  chatId: string;

  @ApiProperty({
    description: "Telegram username (optional)",
    example: "john_doe",
    required: false,
  })
  @IsString()
  @IsOptional()
  username?: string;

  @ApiProperty({
    description: "Unlink telegram account",
    example: false,
    required: false,
  })
  @IsBoolean()
  @IsOptional()
  unlink?: boolean;
}

export class TelegramLinkResponseDto {
  @ApiProperty({ description: "Success status", example: true })
  success: boolean;

  @ApiProperty({
    description: "Response message",
    example: "Telegram успешно подключен",
  })
  message: string;
}

export class TelegramLinkRequestResponseDto {
  @ApiProperty({
    description: "Deep link URL to start bot",
    example: "https://t.me/pricewatch_bot?start=abc123xyz456",
  })
  deepLink: string;
}
