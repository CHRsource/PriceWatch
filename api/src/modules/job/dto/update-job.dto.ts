import { ApiProperty } from '@nestjs/swagger';

export class UpdateJobDto {
  @ApiProperty({
    example: 'failed',
    enum: ['pending', 'running', 'failed', 'done'],
    required: false,
  })
  status?: 'pending' | 'running' | 'failed' | 'done';

  @ApiProperty({ example: 3, required: false })
  attempt?: number;

  @ApiProperty({ example: 'Request timeout', required: false })
  errorMessage?: string;
}
