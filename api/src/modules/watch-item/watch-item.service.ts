import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  Repository,
  FindOptionsWhere,
  Between,
  MoreThanOrEqual,
  LessThanOrEqual,
} from "typeorm";
import { WatchItem } from "./entities/watch-item.entity";
import { PriceHistory } from "./entities/price-history.entity";
import { Snapshot } from "./entities/snapshot.entity";
import { CreateWatchItemDto } from "./dto/create-watch-item.dto";
import { UpdateWatchItemDto } from "./dto/update-watch-item.dto";
import {
  PaginationQueryDto,
  PaginatedResponseDto,
} from "../../common/dto/pagination.dto";
import { QueryFailedError } from "typeorm";
import { JobService } from "../job/job.service";

@Injectable()
export class WatchItemService {
  constructor(
    @InjectRepository(WatchItem)
    private readonly watchItemRepository: Repository<WatchItem>,
    @InjectRepository(PriceHistory)
    private readonly priceHistoryRepository: Repository<PriceHistory>,
    @InjectRepository(Snapshot)
    private readonly snapshotRepository: Repository<Snapshot>,
    private readonly jobService: JobService,
  ) {}

  async create(userId: string, dto: CreateWatchItemDto): Promise<WatchItem> {
    if (!userId) {
      throw new UnauthorizedException("Missing authenticated user id");
    }
    const entity = this.watchItemRepository.create({
      user_id: userId,
      url: dto.url,
      domain: dto.domain,
      threshold_mode: dto.threshold_mode,
      threshold_value: dto.threshold_value,
      threshold_currency: dto.threshold_currency,
      threshold_percent: dto.threshold_percent,
      check_interval_min: dto.check_interval_min ?? 60,
    });
    return await this.watchItemRepository.save(entity);
  }

  async findAll(
    userId: string,
    query: PaginationQueryDto & {
      domain?: string;
      status?: string;
      type?: string;
      sort?: string;
    },
  ): Promise<PaginatedResponseDto<WatchItem>> {
    const where: FindOptionsWhere<WatchItem> = {
      user_id: userId,
    } as FindOptionsWhere<WatchItem>;
    if (query.domain) (where as any).domain = query.domain;
    if (query.status) (where as any).status = query.status as any;

    const order: Record<string, "ASC" | "DESC"> = {};
    if (query.sort) {
      const [field, dir] = query.sort.split(":");
      if (field) order[field] = dir?.toUpperCase() === "ASC" ? "ASC" : "DESC";
    } else {
      order["created_at"] = "DESC";
    }

    const [items, total] = await this.watchItemRepository.findAndCount({
      where,
      order,
      skip: query.offset ?? 0,
      take: query.limit ?? 20,
    });

    // Enrich items with price data from price_history
    const enrichedItems = await Promise.all(
      items.map((item) => this.enrichWithPriceData(item)),
    );

    return { items: enrichedItems, total };
  }

  async findOne(userId: string, id: string): Promise<WatchItem> {
    try {
      const item = await this.watchItemRepository.findOne({
        where: { id, user_id: userId },
      });
      if (!item) throw new NotFoundException("Watch item not found");
      return await this.enrichWithPriceData(item);
    } catch (error) {
      // Дополнительная защита на случай, если пайп не сработает
      if (error instanceof QueryFailedError) {
        if (error.message.includes("invalid input syntax for type uuid")) {
          throw new BadRequestException("Invalid UUID format");
        }
      }
      throw error;
    }
  }

  async update(
    userId: string,
    id: string,
    dto: UpdateWatchItemDto,
  ): Promise<WatchItem> {
    try {
      const item = await this.findOne(userId, id);

      // Нормализуем валюту к верхнему регистру
      if (dto.threshold_currency) {
        dto.threshold_currency = dto.threshold_currency.toUpperCase();
      }

      Object.assign(item, dto);
      return await this.watchItemRepository.save(item);
    } catch (error) {
      if (error instanceof QueryFailedError) {
        // Обрабатываем ошибки базы данных
        if (error.message.includes("value too long for type character(3)")) {
          throw new BadRequestException(
            "Currency must be exactly 3 characters",
          );
        }
        if (error.message.includes("invalid input syntax for type")) {
          throw new BadRequestException("Invalid data format");
        }
      }
      throw error;
    }
  }

  async remove(userId: string, id: string): Promise<void> {
    const item = await this.findOne(userId, id);
    await this.watchItemRepository.remove(item);
  }

  async manualCheck(
    userId: string,
    id: string,
  ): Promise<{ queued: boolean; jobId: string; redisJobId: string }> {
    const item = await this.findOne(userId, id);

    const { jobId, queuedAs } = await this.jobService.createScanJob(
      item.url,
      item.id,
      userId,
    );

    // Устанавливаем статус pending при создании задачи
    await this.watchItemRepository.update(item.id, {
      status: "pending" as any,
      last_checked_at: new Date(),
    });

    return { queued: true, jobId, redisJobId: queuedAs };
  }

  // Метод для обновления статуса WatchItem (используется в JobService)
  async updateStatus(
    watchItemId: string,
    status: "pending" | "running" | "active" | "paused",
  ): Promise<void> {
    await this.watchItemRepository.update(watchItemId, {
      status: status as any,
    });
  }

  async getHistory(
    userId: string,
    id: string,
    query: {
      offset?: number;
      limit?: number;
      from?: Date;
      to?: Date;
      sort?: string;
    },
  ): Promise<PaginatedResponseDto<PriceHistory>> {
    await this.findOne(userId, id);

    let where: FindOptionsWhere<PriceHistory> | any = { watch_item_id: id };
    if (query.from && query.to) {
      where.checked_at = Between(query.from, query.to);
    } else if (query.from) {
      where.checked_at = MoreThanOrEqual(query.from);
    } else if (query.to) {
      where.checked_at = LessThanOrEqual(query.to);
    }

    const order: Record<string, "ASC" | "DESC"> = {};
    if (query.sort) {
      const [field, dir] = query.sort.split(":");
      if (field) order[field] = dir?.toUpperCase() === "ASC" ? "ASC" : "DESC";
    } else {
      order["checked_at"] = "DESC";
    }

    const [items, total] = await this.priceHistoryRepository.findAndCount({
      where,
      order,
      skip: query.offset ?? 0,
      take: query.limit ?? 50,
    });

    return { items, total };
  }

  async getSnapshots(
    userId: string,
    id: string,
    query: { offset?: number; limit?: number; sort?: string },
  ): Promise<PaginatedResponseDto<Snapshot>> {
    await this.findOne(userId, id);

    const order: Record<string, "ASC" | "DESC"> = {};
    if (query.sort) {
      const [field, dir] = query.sort.split(":");
      if (field) order[field] = dir?.toUpperCase() === "ASC" ? "ASC" : "DESC";
    } else {
      order["created_at"] = "DESC";
    }

    const [items, total] = await this.snapshotRepository.findAndCount({
      where: { watch_item_id: id } as FindOptionsWhere<Snapshot>,
      order,
      skip: query.offset ?? 0,
      take: query.limit ?? 50,
    });
    return { items, total };
  }

  async getSnapshot(
    userId: string,
    id: string,
    snapshotId: string,
  ): Promise<Snapshot> {
    await this.findOne(userId, id);
    const snap = await this.snapshotRepository.findOne({
      where: { id: snapshotId, watch_item_id: id },
    });
    if (!snap) throw new NotFoundException("Snapshot not found");
    return snap;
  }

  // Private helper to enrich watch item with price data from price_history
  private async enrichWithPriceData(item: WatchItem): Promise<any> {
    // Get the last 2 price history entries for current and previous price
    const priceHistory = await this.priceHistoryRepository.find({
      where: { watch_item_id: item.id },
      order: { checked_at: "DESC" },
      take: 2,
    });

    const lastEntry = priceHistory[0];
    const previousEntry = priceHistory[1];

    // Get notification count (if needed)
    // For now, we'll skip this to keep it simple

    return {
      ...item,
      currentPrice: lastEntry?.price
        ? parseFloat(lastEntry.price.toString())
        : undefined,
      previousPrice: previousEntry?.price
        ? parseFloat(previousEntry.price.toString())
        : lastEntry?.price
          ? parseFloat(lastEntry.price.toString())
          : undefined,
      currency: lastEntry?.currency || "RUB",
      inStock: lastEntry?.in_stock ?? undefined,
      notificationCount: 0, // TODO: implement if needed
    };
  }
}
