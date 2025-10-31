import { IsBoolean, IsUrl, IsOptional } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class DryRunDto {
  @ApiProperty({
    example: "https://ozon.ru/product/123",
    description: "URL для тестового парсинга",
  })
  @IsUrl()
  url: string;

  @ApiProperty({
    example: false,
    description: "Сохранять ли снапшот страницы",
    required: false,
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  save_snapshot?: boolean = false;
}
