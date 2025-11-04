import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { HealthResponseDto, ReadinessResponseDto } from './dto';

@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Базовая проверка здоровья сервиса' })
  @ApiResponse({ 
    status: 200, 
    description: 'Сервис работает',
    type: HealthResponseDto
  })
  checkHealth(): HealthResponseDto {
    return this.healthService.getHealthStatus();
  }

  @Get('ready')
  @ApiOperation({ summary: 'Проверка готовности сервиса (БД, Redis)' })
  @ApiResponse({ 
    status: 200, 
    description: 'Сервис готов к работе',
    type: ReadinessResponseDto
  })
  @ApiResponse({ 
    status: 503, 
    description: 'Сервис не готов',
    type: ReadinessResponseDto
  })
  async checkReadiness(): Promise<ReadinessResponseDto> {
    return this.healthService.getReadiness();
  }

  @Get('metrics')
  @ApiOperation({ summary: 'Метрики Prometheus' })
  @ApiResponse({ 
    status: 200, 
    description: 'Метрики в текстовом формате' 
  })
  async getMetrics(): Promise<string> {
    return this.healthService.getMetrics();
  }
}