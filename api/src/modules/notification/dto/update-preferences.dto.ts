import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  IsNumber,
  Min,
  Max,
  ValidateNested,
} from "class-validator";
import { Type } from "class-transformer";

class ChannelsDto {
  @ApiProperty({
    description: "Email notifications enabled",
    example: true,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @ApiProperty({
    description: "Telegram notifications enabled",
    example: false,
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  telegram?: boolean;
}

class QuietHoursDto {
  @ApiProperty({
    description: "Start time (HH:mm)",
    example: "22:00",
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "from must be in HH:mm format",
  })
  from?: string;

  @ApiProperty({
    description: "End time (HH:mm)",
    example: "08:00",
    required: false,
  })
  @IsOptional()
  @IsString()
  @Matches(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/, {
    message: "to must be in HH:mm format",
  })
  to?: string;
}

class AntiJitterDto {
  @ApiProperty({
    description: "Minimum price change percentage to trigger notification",
    example: 3,
    minimum: 0,
    maximum: 100,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  min_change_percent?: number;

  @ApiProperty({
    description: "Minimum interval between notifications in hours",
    example: 6,
    minimum: 1,
    maximum: 168,
    required: false,
  })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(168)
  min_interval_hours?: number;
}

export class UpdatePreferencesDto {
  @ApiProperty({
    description: "Enabled notification channels",
    type: ChannelsDto,
    required: false,
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => ChannelsDto)
  channels?: ChannelsDto;

  @ApiProperty({
    description: "Quiet hours when notifications are not sent",
    type: QuietHoursDto,
    required: false,
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => QuietHoursDto)
  quiet_hours?: QuietHoursDto;

  @ApiProperty({
    description: "Anti-jitter settings to prevent notification spam",
    type: AntiJitterDto,
    required: false,
  })
  @IsOptional()
  @IsObject()
  @ValidateNested()
  @Type(() => AntiJitterDto)
  anti_jitter?: AntiJitterDto;
}
