import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";

export class UpdateProfileDto {
  @ApiProperty({
    description: "User display name",
    required: false,
    example: "Kristina",
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({
    description: "User timezone (IANA)",
    required: false,
    example: "Europe/Moscow",
  })
  @IsOptional()
  @IsString()
  timezone?: string;
}
