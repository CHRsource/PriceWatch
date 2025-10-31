import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  Min,
  ValidateIf,
  IsNumber,
  Length,
  Matches,
} from "class-validator";
import { ThresholdMode } from "../../../common/enums";

export class CreateWatchItemDto {
  @ApiProperty({
    description: "URL товара",
    example: "https://www.ozon.ru/product/123",
  })
  @IsUrl()
  url: string;

  @ApiProperty({ description: "Домен", example: "ozon.ru" })
  @IsString()
  @IsNotEmpty()
  domain: string;

  @ApiProperty({ enum: ThresholdMode, description: "Режим порога" })
  @IsEnum(ThresholdMode)
  threshold_mode: ThresholdMode;

  @ApiPropertyOptional({ description: "Пороговая цена", example: 9999.99 })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.BELOW)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  threshold_value?: number;

  @ApiPropertyOptional({
    description: "Валюта порога (ISO 4217)",
    example: "RUB",
    maxLength: 3,
  })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.BELOW)
  @IsString()
  @Length(3, 3, { message: "Валюта должна содержать 3 символа" })
  @Matches(/^[A-Z]{3}$/, {
    message: "Валюта должна содержать 3 заглавных буквы",
  })
  threshold_currency?: string;

  @ApiPropertyOptional({ description: "Порог изменения в %", example: 10 })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.CHANGE_PCT)
  @IsNumber()
  @Min(0)
  @Max(100)
  threshold_percent?: number;

  @ApiPropertyOptional({
    description: "Интервал проверки в минутах",
    example: 60,
    default: 60,
    minimum: 5,
    maximum: 1440,
  })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1440)
  check_interval_min?: number = 60;
}
