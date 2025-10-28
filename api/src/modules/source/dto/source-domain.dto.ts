import { ApiProperty } from "@nestjs/swagger";

export class SourceDomainDto {
  @ApiProperty()
  domain: string;

  @ApiProperty()
  has_llm_selectors: boolean;

  @ApiProperty()
  success_ratio_24h: number;

  @ApiProperty()
  avg_latency_ms: number;

  @ApiProperty({ enum: ['ok', 'throttled', 'disabled'] })
  status: string;
}
