import { ApiProperty } from '@nestjs/swagger';

export class ReadinessResponseDto {
  @ApiProperty({ 
    example: 'ok', 
    enum: ['ok', 'error'],
    description: 'Общий статус готовности сервиса' 
  })
  status: 'ok' | 'error';

  @ApiProperty({
    description: 'Детали статусов компонентов',
    example: { 
      database: true, 
      redis: true 
    }
  })
  details: {
    database: boolean;
    redis: boolean;
    [key: string]: any;
  };

  @ApiProperty({ 
    example: '2024-01-01T00:00:00.000Z',
    description: 'Время формирования ответа в формате ISO 8601' 
  })
  timestamp: string;
}