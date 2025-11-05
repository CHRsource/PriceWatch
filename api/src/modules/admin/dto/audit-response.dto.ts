import { ApiProperty } from "@nestjs/swagger";

export class AuditResponseDto {
  @ApiProperty({ example: "admin_1" }) actor!: string;
  @ApiProperty({ example: "2025-10-01T08:00:00Z" }) timestamp!: string;
  @ApiProperty({ example: "disabled domain shop.example" }) action!: string;
  @ApiProperty({ example: {}, required: false }) meta?: Record<string, any>;
}
