import { ApiProperty } from "@nestjs/swagger";

export class QueueResponseDto {
  @ApiProperty({ example: "queue.check" }) name!: string;
  @ApiProperty({ example: 12 }) ready!: number;
  @ApiProperty({ example: 3 }) in_progress!: number;
  @ApiProperty({ example: 4 }) failed_1h!: number;
}
