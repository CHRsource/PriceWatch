// src/modules/extractor/dto/dry-run-response.dto.ts
import { ApiProperty } from "@nestjs/swagger";

export class PriceDataDto {
  @ApiProperty({ example: 29990, description: "Числовое значение цены" })
  value: number;

  @ApiProperty({ example: "RUB", description: "Валюта" })
  currency: string;

  @ApiProperty({ example: "29 990 ₽", description: "Исходный текст цены" })
  raw: string;
}

export class SelectorsUsedDto {
  @ApiProperty({ example: "#price", description: "CSS селектор для цены" })
  price: string;

  @ApiProperty({ example: ".instock", description: "CSS селектор для наличия" })
  availability: string;
}

export class DryRunResponseDto {
  @ApiProperty({ example: "ozon.ru", description: "Домен сайта" })
  domain: string;

  @ApiProperty({ type: PriceDataDto, description: "Данные о цене" })
  price: PriceDataDto;

  @ApiProperty({
    example: "in_stock",
    description: "Статус наличия",
    enum: ["in_stock", "out_of_stock", "unknown"],
  })
  availability: string;

  @ApiProperty({
    type: SelectorsUsedDto,
    description: "Использованные селекторы",
  })
  selectors_used: SelectorsUsedDto;

  @ApiProperty({
    example: "llm",
    description: "Источник селекторов",
    enum: ["llm", "fallback"],
  })
  selectors_source: string;

  @ApiProperty({ example: 0.95, description: "Уверенность LLM" })
  llm_confidence: number;

  @ApiProperty({
    example: null,
    description: "ID снапшота если сохранен",
    nullable: true,
  })
  snapshot_id: string | null;
}
