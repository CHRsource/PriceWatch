import { Controller, Get, Param } from '@nestjs/common';
import { SourceService } from './source.service';
import {
    ApiOperation,
    ApiResponse,
    ApiTags,
  } from "@nestjs/swagger";
import { SourceDomainDto } from './dto/source-domain.dto';
import { SourceDetailDto } from './dto/source-detail.dto';

@ApiTags('Sources')
@Controller('sources')
export class SourceController {
  constructor(private readonly sourceService: SourceService) {}

  @Get()
    @ApiOperation({ summary: 'Список поддерживаемых доменов' })
    @ApiResponse({ status: 200, type: SourceDomainDto, isArray: true })
    async getAll(): Promise<{ domains: SourceDomainDto[] }> {
    const domains = await this.sourceService.findAll();
    return { domains };
    }

    @Get(':domain')
    @ApiOperation({ summary: 'Детали домена (селекторы, маски цен)' })
    @ApiResponse({ status: 200, type: SourceDetailDto })
    @ApiResponse({ status: 404, description: 'Домен не найден' })
    async getOne(@Param('domain') domain: string): Promise<SourceDetailDto> {
    return this.sourceService.findOne(domain);
    }
}
