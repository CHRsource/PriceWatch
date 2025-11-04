import { ApiProperty } from '@nestjs/swagger';

export class HealthResponseDto {
  @ApiProperty({ 
    example: 'ok', 
    description: 'Статус сервиса',
    enum: ['ok', 'error']
  })
  status: string;

  @ApiProperty({ 
    example: '2024-01-01T00:00:00.000Z', 
    description: 'Время сервера' 
  })
  timestamp: string;
}