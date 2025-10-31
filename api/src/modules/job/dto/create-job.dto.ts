import { ApiProperty } from '@nestjs/swagger';

export class CreateJobDto {
  @ApiProperty({ example: 'check', enum: ['check', 'notify', 'housekeeping'] })
  type: 'check' | 'notify' | 'housekeeping';

  @ApiProperty({ example: 'shop.example' })
  domain: string;

  @ApiProperty({ example: 'wi_123' })
  watch_item_id: string;
}
