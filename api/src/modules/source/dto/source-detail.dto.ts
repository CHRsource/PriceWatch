import { ApiProperty } from "@nestjs/swagger";

export class SourceDetailDto {
  @ApiProperty()
  domain: string;

  @ApiProperty({ type: [String] })
  price_selectors: string[];

  @ApiProperty({ type: [String] })
  availability_selectors: string[];

  @ApiProperty({ type: [String] })
  currency_hints: string[];

  @ApiProperty({ enum: ["llm", "manual"] })
  selectors_source: string;

  @ApiProperty()
  llm_confidence: number;

  @ApiProperty()
  last_updated: string;
}
