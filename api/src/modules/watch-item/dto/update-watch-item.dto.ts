import { ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsEnum,
  IsInt,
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
import { ThresholdMode, WatchItemStatus } from "../../../common/enums";

export class UpdateWatchItemDto {
  @ApiPropertyOptional({ description: "URL товара" })
  @IsOptional()
  @IsUrl()
  url?: string;

  @ApiPropertyOptional({ description: "Домен" })
  @IsOptional()
  @IsString()
  domain?: string;

  @ApiPropertyOptional({ enum: ThresholdMode, description: "Режим порога" })
  @IsOptional()
  @IsEnum(ThresholdMode)
  threshold_mode?: ThresholdMode;

  @ApiPropertyOptional({ description: "Пороговая цена" })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.BELOW)
  @IsNumber({ allowNaN: false, allowInfinity: false })
  @Min(0)
  threshold_value?: number;

  @ApiPropertyOptional({ description: "Валюта порога (ISO 4217)" })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.BELOW)
  @IsString()
  @Length(3, 3, { message: "Currency must be exactly 3 characters" })
  @Matches(/^[A-Z]{3}$/, { message: "Currency must be 3 uppercase letters" })
  threshold_currency?: string;

  @ApiPropertyOptional({ description: "Порог изменения в %" })
  @ValidateIf((o) => o.threshold_mode === ThresholdMode.CHANGE_PCT)
  @IsNumber()
  @Min(0)
  @Max(100)
  threshold_percent?: number;

  @ApiPropertyOptional({
    description: "Интервал проверки в минутах",
    minimum: 5,
    maximum: 1440,
  })
  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(1440)
  check_interval_min?: number;

  @ApiPropertyOptional({
    enum: WatchItemStatus,
    description: "Статус наблюдения",
  })
  @IsOptional()
  @IsEnum(WatchItemStatus)
  status?: WatchItemStatus;
}
