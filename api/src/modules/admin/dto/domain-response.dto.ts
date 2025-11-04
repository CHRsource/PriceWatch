import { ApiProperty } from '@nestjs/swagger';

export class DomainResponseDto {
  @ApiProperty({ example: 'shop.example' })
  domain!: string;

  @ApiProperty({ example: 'ok', enum: ['ok', 'throttled', 'disabled'] })
  status!: 'ok' | 'throttled' | 'disabled';

  @ApiProperty({ example: 0.08 })
  error_rate_1h!: number;

  @ApiProperty({ example: 1700 })
  avg_latency_ms!: number;

  @ApiProperty({ example: 'HTTP 403', required: false, nullable: true })
  last_error?: string | null;

  @ApiProperty({ example: 1 })
  backoff_level!: number;
}
