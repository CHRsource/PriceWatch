import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  Notification,
  NotificationPreferences,
  NotificationChannel,
  NotificationStatus,
} from "./entities";
import { UpdatePreferencesDto } from "./dto";

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(NotificationPreferences)
    private readonly preferencesRepository: Repository<NotificationPreferences>,
  ) {}

  async findAll(
    userId: string,
    filters?: {
      status?: NotificationStatus;
      channel?: NotificationChannel;
      watch_item_id?: string;
      limit?: number;
      offset?: number;
    },
  ) {
    const query = this.notificationRepository
      .createQueryBuilder("notification")
      .where("notification.user_id = :userId", { userId });

    if (filters?.status) {
      query.andWhere("notification.status = :status", {
        status: filters.status,
      });
    }

    if (filters?.channel) {
      query.andWhere("notification.channel = :channel", {
        channel: filters.channel,
      });
    }

    if (filters?.watch_item_id) {
      query.andWhere("notification.watch_item_id = :watchItemId", {
        watchItemId: filters.watch_item_id,
      });
    }

    query.orderBy("notification.created_at", "DESC");

    if (filters?.limit) {
      query.take(filters.limit);
    }

    if (filters?.offset) {
      query.skip(filters.offset);
    }

    const [notifications, total] = await query.getManyAndCount();

    return {
      notifications: notifications.map((n) => ({
        id: n.id,
        watch_item_id: n.watch_item_id,
        channel: n.channel,
        status: n.status,
        subject: n.subject,
        created_at: n.created_at,
        sent_at: n.sent_at,
      })),
      total,
    };
  }

  async getPreferences(userId: string) {
    let preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences) {
      // Create default preferences
      preferences = this.preferencesRepository.create({
        user_id: userId,
        channels: { email: true, telegram: false },
        anti_jitter: { min_change_percent: 3, min_interval_hours: 6 },
      });
      await this.preferencesRepository.save(preferences);
    }

    return {
      channels: preferences.channels,
      quiet_hours: preferences.quiet_hours,
      anti_jitter: preferences.anti_jitter,
    };
  }

  async updatePreferences(userId: string, dto: UpdatePreferencesDto) {
    let preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences) {
      preferences = this.preferencesRepository.create({
        user_id: userId,
        channels: { email: true, telegram: false },
        anti_jitter: { min_change_percent: 3, min_interval_hours: 6 },
      });
    }

    if (dto.channels) {
      preferences.channels = {
        ...preferences.channels,
        ...dto.channels,
      };
    }

    if (dto.quiet_hours !== undefined) {
      if (dto.quiet_hours === null) {
        preferences.quiet_hours = undefined;
      } else if (dto.quiet_hours.from && dto.quiet_hours.to) {
        preferences.quiet_hours = {
          from: dto.quiet_hours.from,
          to: dto.quiet_hours.to,
        };
      }
    }

    if (dto.anti_jitter) {
      preferences.anti_jitter = {
        ...preferences.anti_jitter,
        ...dto.anti_jitter,
      };
    }

    await this.preferencesRepository.save(preferences);

    return {
      channels: preferences.channels,
      quiet_hours: preferences.quiet_hours,
      anti_jitter: preferences.anti_jitter,
    };
  }

  async sendTest(userId: string) {
    const preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences) {
      throw new NotFoundException("Notification preferences not found");
    }

    const enabledChannels: NotificationChannel[] = [];
    if (preferences.channels.email) {
      enabledChannels.push(NotificationChannel.EMAIL);
    }
    if (preferences.channels.telegram) {
      enabledChannels.push(NotificationChannel.TELEGRAM);
    }

    if (enabledChannels.length === 0) {
      throw new BadRequestException("No notification channels enabled");
    }

    // Create test notifications for each enabled channel
    for (const channel of enabledChannels) {
      const notification = this.notificationRepository.create({
        user_id: userId,
        channel,
        status: NotificationStatus.PENDING,
        subject: "Test Notification",
        body: "This is a test notification from PriceWatch",
        payload: {
          title: "Test",
        },
      });

      await this.notificationRepository.save(notification);
      this.logger.log(
        `Test notification created for user ${userId} via ${channel}`,
      );
    }

    return {
      message: "Test notifications queued",
      channels: enabledChannels,
    };
  }

  async verifyEmail(userId: string, _email: string) {
    let preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences) {
      preferences = this.preferencesRepository.create({
        user_id: userId,
        channels: { email: true, telegram: false },
        anti_jitter: { min_change_percent: 3, min_interval_hours: 6 },
      });
    }

    // Generate 6-digit verification code
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    preferences.email_verification_code = code;
    preferences.email_verification_sent_at = new Date();

    await this.preferencesRepository.save(preferences);

    // TODO: Send email with verification code
    this.logger.log(
      `Email verification code generated for user ${userId}: ${code}`,
    );

    return {
      message: "Verification code sent to email",
    };
  }

  async confirmEmail(userId: string, email: string, code: string) {
    const preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences || !preferences.email_verification_code) {
      throw new BadRequestException("No verification code found");
    }

    // Check if code is expired (15 minutes)
    const sentAt = preferences.email_verification_sent_at;
    if (sentAt) {
      const now = new Date();
      const diffMinutes = (now.getTime() - sentAt.getTime()) / 1000 / 60;
      if (diffMinutes > 15) {
        throw new BadRequestException("Verification code expired");
      }
    }

    if (preferences.email_verification_code !== code) {
      throw new BadRequestException("Invalid verification code");
    }

    // Mark email as verified
    preferences.email_verification_code = undefined;
    preferences.email_verification_sent_at = undefined;

    await this.preferencesRepository.save(preferences);

    this.logger.log(`Email verified for user ${userId}`);

    return {
      message: "Email verified successfully",
    };
  }
}
