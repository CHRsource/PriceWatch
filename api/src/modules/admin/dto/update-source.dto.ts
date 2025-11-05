import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsArray, IsOptional, IsString } from "class-validator";

export class UpdateSourceDto {
  @ApiPropertyOptional({ example: ["#price", ".product-price"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  price_selectors?: string[];

  @ApiPropertyOptional({ example: [".instock", ".availability"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  availability_selectors?: string[];

  @ApiPropertyOptional({ example: ["₽", "RUB"] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  currency_hints?: string[];

  @ApiPropertyOptional({ example: "manual" })
  @IsOptional()
  @IsString()
  selectors_source?: string;
}
