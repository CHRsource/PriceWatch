import { ApiProperty } from "@nestjs/swagger";

export class UserResponseDto {
  @ApiProperty({ example: "u_123" })
  user_id!: string;

  @ApiProperty({ example: "user@example.com" })
  email!: string;

  @ApiProperty({ example: "Europe/Moscow" })
  timezone!: string;

  @ApiProperty({ example: "Kristina", required: false, nullable: true })
  name?: string | null;

  @ApiProperty({
    example: { max_watch_items: 50, max_manual_checks_per_day: 20 },
    description: "User quotas summary",
  })
  quotas!: { max_watch_items: number; max_manual_checks_per_day: number };
}


