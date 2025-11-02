import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsIn, IsString, IsInt, Min } from "class-validator";
import { Type } from "class-transformer";

export class FindJobsDto {
  @ApiPropertyOptional({ enum: ["pending", "running", "failed", "done"] })
  @IsOptional()
  @IsIn(["pending", "running", "failed", "done"])
  status?: "pending" | "running" | "failed" | "done";

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  domain?: string;

  // Используем snake_case в API, но в TS мы можем маппить дальше
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  watch_item_id?: string;

  @ApiPropertyOptional({ enum: ["check", "notify", "housekeeping"] })
  @IsOptional()
  @IsIn(["check", "notify", "housekeeping"])
  type?: "check" | "notify" | "housekeeping";

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  limit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}
