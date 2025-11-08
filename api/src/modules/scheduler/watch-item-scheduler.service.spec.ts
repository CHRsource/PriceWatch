import { Test, TestingModule } from "@nestjs/testing";
import { ConfigService } from "@nestjs/config";
import { getRepositoryToken } from "@nestjs/typeorm";
import { WatchItemSchedulerService } from "./watch-item-scheduler.service";
import { WatchItem } from "../watch-item/entities/watch-item.entity";
import { JobService } from "../job/job.service";
import { WatchItemStatus } from "../../common/enums";

describe("WatchItemSchedulerService", () => {
  let service: WatchItemSchedulerService;
  let mockWatchItemRepository: any;
  let mockJobService: any;
  let mockConfigService: any;

  beforeEach(async () => {
    // Create mock repository with QueryBuilder
    const mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      getMany: jest.fn().mockResolvedValue([]),
    };

    mockWatchItemRepository = {
      createQueryBuilder: jest.fn().mockReturnValue(mockQueryBuilder),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };

    mockJobService = {
      createScanJob: jest
        .fn()
        .mockResolvedValue({ jobId: "test-job", queuedAs: "redis-job-id" }),
    };

    mockConfigService = {
      get: jest.fn((key: string, defaultValue: string) => {
        const config: Record<string, string> = {
          SCHEDULER_ENABLED: "true",
          SCHEDULER_BATCH_LIMIT: "100",
        };
        return config[key] || defaultValue;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WatchItemSchedulerService,
        {
          provide: getRepositoryToken(WatchItem),
          useValue: mockWatchItemRepository,
        },
        {
          provide: JobService,
          useValue: mockJobService,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<WatchItemSchedulerService>(WatchItemSchedulerService);
  });

  it("should be defined", () => {
    expect(service).toBeDefined();
  });

  describe("scheduleDueWatchItems", () => {
    it("should not run when scheduler is disabled", async () => {
      mockConfigService.get = jest
        .fn()
        .mockReturnValueOnce("false")
        .mockReturnValue("100");

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          WatchItemSchedulerService,
          {
            provide: getRepositoryToken(WatchItem),
            useValue: mockWatchItemRepository,
          },
          {
            provide: JobService,
            useValue: mockJobService,
          },
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      const disabledService = module.get<WatchItemSchedulerService>(
        WatchItemSchedulerService,
      );

      await disabledService.scheduleDueWatchItems();

      expect(mockWatchItemRepository.createQueryBuilder).not.toHaveBeenCalled();
    });

    it("should fetch and process due watch items", async () => {
      const dueItems: Partial<WatchItem>[] = [
        {
          id: "item-1",
          url: "https://example.com/product1",
          user_id: "user-1",
          status: WatchItemStatus.ACTIVE,
          check_interval_min: 60,
          last_checked_at: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        },
        {
          id: "item-2",
          url: "https://example.com/product2",
          user_id: "user-2",
          status: WatchItemStatus.ACTIVE,
          check_interval_min: 30,
          last_checked_at: undefined,
        },
      ];

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(dueItems),
      };

      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      await service.scheduleDueWatchItems();

      expect(mockWatchItemRepository.createQueryBuilder).toHaveBeenCalledWith(
        "watch_item",
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        "watch_item.status = :status",
        { status: WatchItemStatus.ACTIVE },
      );
      expect(mockJobService.createScanJob).toHaveBeenCalledTimes(2);
      expect(mockJobService.createScanJob).toHaveBeenCalledWith(
        "https://example.com/product1",
        "item-1",
        "user-1",
      );
      expect(mockJobService.createScanJob).toHaveBeenCalledWith(
        "https://example.com/product2",
        "item-2",
        "user-2",
      );
      expect(mockWatchItemRepository.update).toHaveBeenCalledTimes(2);
    });

    it("should handle enqueue errors gracefully", async () => {
      const dueItems: Partial<WatchItem>[] = [
        {
          id: "item-1",
          url: "https://example.com/product1",
          user_id: "user-1",
          status: WatchItemStatus.ACTIVE,
        },
      ];

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(dueItems),
      };

      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);
      mockJobService.createScanJob = jest
        .fn()
        .mockRejectedValue(new Error("Redis connection failed"));

      await expect(service.scheduleDueWatchItems()).resolves.not.toThrow();
    });

    it("should respect batch limit", async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };

      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      await service.scheduleDueWatchItems();

      expect(mockQueryBuilder.limit).toHaveBeenCalledWith(100);
    });

    it("should update watch item status to pending after enqueue", async () => {
      const dueItems: Partial<WatchItem>[] = [
        {
          id: "item-1",
          url: "https://example.com/product1",
          user_id: "user-1",
          status: WatchItemStatus.ACTIVE,
        },
      ];

      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(dueItems),
      };

      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      await service.scheduleDueWatchItems();

      expect(mockWatchItemRepository.update).toHaveBeenCalledWith(
        "item-1",
        expect.objectContaining({
          status: WatchItemStatus.PENDING,
          last_checked_at: expect.any(Date),
        }),
      );
    });

    it("should handle database query errors gracefully", async () => {
      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockImplementation(() => {
          throw new Error("Database connection failed");
        });

      await expect(service.scheduleDueWatchItems()).resolves.not.toThrow();
    });
  });

  describe("triggerManually", () => {
    it("should throw error when scheduler is disabled", async () => {
      mockConfigService.get = jest
        .fn()
        .mockReturnValueOnce("false")
        .mockReturnValue("100");

      const module: TestingModule = await Test.createTestingModule({
        providers: [
          WatchItemSchedulerService,
          {
            provide: getRepositoryToken(WatchItem),
            useValue: mockWatchItemRepository,
          },
          {
            provide: JobService,
            useValue: mockJobService,
          },
          {
            provide: ConfigService,
            useValue: mockConfigService,
          },
        ],
      }).compile();

      const disabledService = module.get<WatchItemSchedulerService>(
        WatchItemSchedulerService,
      );

      await expect(disabledService.triggerManually()).rejects.toThrow(
        "Scheduler is disabled",
      );
    });

    it("should call scheduleDueWatchItems when enabled", async () => {
      const mockQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        limit: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };

      mockWatchItemRepository.createQueryBuilder = jest
        .fn()
        .mockReturnValue(mockQueryBuilder);

      const result = await service.triggerManually();

      expect(result).toEqual({
        found: 0,
        enqueued: 0,
        errors: 0,
      });
      expect(mockWatchItemRepository.createQueryBuilder).toHaveBeenCalled();
    });
  });
});
