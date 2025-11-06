import { ApiProperty } from "@nestjs/swagger";
import { WatchItemStatus, ThresholdMode } from "../../../common/enums";

export class WatchItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  url: string;

  @ApiProperty()
  domain: string;

  @ApiProperty({ enum: ThresholdMode })
  threshold_mode: ThresholdMode;

  @ApiProperty({ required: false })
  threshold_value?: number;

  @ApiProperty({ required: false })
  threshold_currency?: string;

  @ApiProperty({ required: false })
  threshold_percent?: number;

  @ApiProperty({ enum: WatchItemStatus })
  status: WatchItemStatus;

  @ApiProperty()
  check_interval_min: number;

  @ApiProperty({ required: false })
  reference_price?: number;

  @ApiProperty({ required: false })
  reference_price_updated_at?: Date;

  @ApiProperty()
  created_at: Date;

  @ApiProperty()
  updated_at: Date;

  @ApiProperty({ required: false })
  last_checked_at?: Date;

  @ApiProperty({ required: false })
  product_name?: string;
}
