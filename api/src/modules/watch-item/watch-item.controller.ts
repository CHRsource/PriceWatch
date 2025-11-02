import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
  UnauthorizedException,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { WatchItemService } from "./watch-item.service";
import { CreateWatchItemDto } from "./dto/create-watch-item.dto";
import { UpdateWatchItemDto } from "./dto/update-watch-item.dto";
import { PaginationQueryDto } from "../../common/dto/pagination.dto";
import { PriceHistoryQueryDto } from "./dto/price-history-query.dto";
import { UUIDValidationPipe } from "../../common/pipes/uuid-validation.pipe";

@ApiTags("Watch Items")
@ApiBearerAuth("JWT-auth")
@UseGuards(JwtAuthGuard)
@Controller("watch-items")
export class WatchItemController {
  constructor(private readonly service: WatchItemService) {}

  @ApiOperation({ summary: "Создать наблюдение" })
  @Post()
  async create(@Request() req: any, @Body() dto: CreateWatchItemDto) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.create(userId, dto);
  }

  @ApiOperation({ summary: "Список наблюдений" })
  @Get()
  async findAll(
    @Request() req: any,
    @Query()
    query: PaginationQueryDto & {
      domain?: string;
      status?: string;
      sort?: string;
    },
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.findAll(userId, query);
  }

  @ApiOperation({ summary: "Детали наблюдения" })
  @Get(":id")
  async findOne(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.findOne(userId, id);
  }

  @ApiOperation({ summary: "Обновить наблюдение" })
  @Patch(":id")
  async update(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
    @Body() dto: UpdateWatchItemDto,
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.update(userId, id, dto);
  }

  @ApiOperation({ summary: "Удалить наблюдение" })
  @Delete(":id")
  async remove(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    await this.service.remove(userId, id);
    return { success: true };
  }

  @ApiOperation({ summary: "Ручная проверка" })
  @Post(":id/check")
  async manualCheck(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.manualCheck(userId, id);
  }

  @ApiOperation({ summary: "История цен" })
  @Get(":id/history")
  async getHistory(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
    @Query() query: PriceHistoryQueryDto,
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.getHistory(userId, id, query);
  }

  @ApiOperation({ summary: "Снимки страницы" })
  @Get(":id/snapshots")
  async getSnapshots(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
    @Query() query: PaginationQueryDto,
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.getSnapshots(userId, id, query);
  }

  @ApiOperation({ summary: "Получить один снимок" })
  @Get(":id/snapshots/:snapshotId")
  async getSnapshot(
    @Request() req: any,
    @Param("id", UUIDValidationPipe) id: string, // Используем кастомный пайп
    @Param("snapshotId", UUIDValidationPipe) snapshotId: string, // Используем кастомный пайп
  ) {
    const userId = req.user?.userId || req.user?.id || req.user?.sub;
    if (!userId) throw new UnauthorizedException();
    return this.service.getSnapshot(userId, id, snapshotId);
  }
}
