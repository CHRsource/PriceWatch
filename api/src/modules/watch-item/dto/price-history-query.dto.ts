import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsDate, IsInt, IsOptional, IsString, Max, Min } from "class-validator";

export class PriceHistoryQueryDto {
  @ApiPropertyOptional({ description: "Смещение", default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({
    description: "Лимит",
    default: 50,
    minimum: 1,
    maximum: 500,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(500)
  limit?: number = 50;

  @ApiPropertyOptional({
    description: "Дата от",
    type: String,
    example: "2025-01-01T00:00:00.000Z",
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @ApiPropertyOptional({
    description: "Дата до",
    type: String,
    example: "2025-01-31T23:59:59.999Z",
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;

  @ApiPropertyOptional({
    description: "Сортировка",
    example: "checked_at:desc",
  })
  @IsOptional()
  @IsString()
  sort?: string;
}
