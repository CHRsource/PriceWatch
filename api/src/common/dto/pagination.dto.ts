import { ApiProperty } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsInt, IsOptional, IsString, Max, Min } from "class-validator";

/**
 * DTO для параметров пагинации
 */
export class PaginationQueryDto {
  @ApiProperty({
    required: false,
    default: 20,
    minimum: 1,
    maximum: 100,
    description: "Количество элементов на странице",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiProperty({
    required: false,
    default: 0,
    minimum: 0,
    description: "Смещение",
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiProperty({
    required: false,
    description: "Сортировка (field:asc|desc)",
    example: "created_at:desc",
  })
  @IsOptional()
  @IsString()
  sort?: string;
}

/**
 * DTO для пагинированного ответа
 */
export class PaginatedResponseDto<T> {
  @ApiProperty({ isArray: true })
  items: T[];

  @ApiProperty({ description: "Общее количество элементов" })
  total: number;
}
