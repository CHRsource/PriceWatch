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
import { EmailService } from "./services/email.service";
import { TelegramService } from "./services/telegram.service";
import { User } from "../user/entities/user.entity";
import { customAlphabet } from "nanoid";

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(NotificationPreferences)
    private readonly preferencesRepository: Repository<NotificationPreferences>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly emailService: EmailService,
    private readonly telegramService: TelegramService,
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

    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const enabledChannels: NotificationChannel[] = [];
    const sentChannels: NotificationChannel[] = [];

    if (preferences.channels.email) {
      enabledChannels.push(NotificationChannel.EMAIL);
    }
    if (preferences.channels.telegram && preferences.telegram_chat_id) {
      enabledChannels.push(NotificationChannel.TELEGRAM);
    }

    if (enabledChannels.length === 0) {
      throw new BadRequestException("No notification channels enabled");
    }

    // Send test notifications for each enabled channel
    for (const channel of enabledChannels) {
      try {
        if (channel === NotificationChannel.EMAIL) {
          await this.emailService.sendTestNotification(user.email);
          sentChannels.push(channel);
        } else if (
          channel === NotificationChannel.TELEGRAM &&
          preferences.telegram_chat_id
        ) {
          await this.telegramService.sendTestNotification(
            preferences.telegram_chat_id,
          );
          sentChannels.push(channel);
        }

        // Save notification record
        const notification = this.notificationRepository.create({
          user_id: userId,
          channel,
          status: NotificationStatus.SENT,
          subject: "Test Notification",
          body: "This is a test notification from PriceWatch",
          payload: {
            title: "Test",
          },
          sent_at: new Date(),
        });

        await this.notificationRepository.save(notification);
        this.logger.log(
          `Test notification sent to user ${userId} via ${channel}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to send test notification via ${channel}:`,
          error,
        );

        // Save failed notification record
        const notification = this.notificationRepository.create({
          user_id: userId,
          channel,
          status: NotificationStatus.FAILED,
          subject: "Test Notification",
          body: "This is a test notification from PriceWatch",
          error_text: error.message,
        });

        await this.notificationRepository.save(notification);
      }
    }

    return {
      message: "Test notifications sent",
      channels: sentChannels,
    };
  }

  async sendTestTelegram(userId: string) {
    const preferences = await this.preferencesRepository.findOne({
      where: { user_id: userId },
    });

    if (!preferences) {
      throw new NotFoundException("Notification preferences not found");
    }

    if (!preferences.telegram_chat_id) {
      throw new BadRequestException(
        "Telegram is not linked to your account. Please link Telegram first.",
      );
    }

    if (!preferences.telegram_verified) {
      throw new BadRequestException("Telegram is not verified");
    }

    try {
      await this.telegramService.sendTestNotification(
        preferences.telegram_chat_id,
      );

      this.logger.log(
        `Test Telegram notification sent to user ${userId}, chat_id: ${preferences.telegram_chat_id}`,
      );

      return {
        message: "Test notification sent to Telegram successfully",
        channel: NotificationChannel.TELEGRAM,
      };
    } catch (error) {
      this.logger.error(
        `Failed to send test Telegram notification to user ${userId}:`,
        error,
      );

      throw new BadRequestException(
        `Failed to send test notification: ${error.message}`,
      );
    }
  }

  async verifyEmail(userId: string, _email: string) {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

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

    // Send email with verification code
    try {
      await this.emailService.sendVerificationCode(user.email, code);
      this.logger.log(
        `Email verification code sent to user ${userId}: ${user.email}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to send verification email to ${user.email}:`,
        error,
      );
      throw new BadRequestException("Failed to send verification email");
    }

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

  async generateTelegramLinkRequest(userId: string) {
    const nanoid = customAlphabet(
      "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
      32,
    );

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

    const token = nanoid();
    preferences.telegram_link_token = token;

    await this.preferencesRepository.save(preferences);

    const botInfo = await this.telegramService.getBotInfo();
    const botUsername = botInfo?.username || "pricewatch_bot";
    const deepLink = `https://t.me/${botUsername}?start=${token}`;

    this.logger.log(`Telegram link request generated for user ${userId}`);

    return { deepLink };
  }

  async linkTelegram(
    token: string,
    chatId: string,
    username?: string,
    unlink?: boolean,
  ) {
    if (unlink) {
      // Unlink by chat ID
      const preferences = await this.preferencesRepository.findOne({
        where: { telegram_chat_id: chatId },
      });

      if (!preferences) {
        throw new NotFoundException("Telegram account not linked");
      }

      preferences.telegram_chat_id = undefined;
      preferences.telegram_link_token = undefined;
      preferences.telegram_verified = false;
      preferences.channels = {
        ...preferences.channels,
        telegram: false,
      };

      await this.preferencesRepository.save(preferences);

      this.logger.log(`Telegram unlinked for chat ${chatId}`);

      return {
        success: true,
        message: "Telegram отключен",
      };
    }

    // Link by token
    const preferences = await this.preferencesRepository.findOne({
      where: { telegram_link_token: token },
    });

    if (!preferences) {
      throw new NotFoundException("Токен не найден или истек");
    }

    // Check if chat_id is already linked to another account
    const existingLink = await this.preferencesRepository.findOne({
      where: { telegram_chat_id: chatId },
    });

    if (existingLink && existingLink.user_id !== preferences.user_id) {
      throw new BadRequestException(
        "Этот Telegram-аккаунт уже привязан к другому пользователю",
      );
    }

    preferences.telegram_chat_id = chatId;
    preferences.telegram_link_token = undefined;
    preferences.telegram_verified = true;
    preferences.channels = {
      ...preferences.channels,
      telegram: true,
    };

    await this.preferencesRepository.save(preferences);

    this.logger.log(
      `Telegram linked for user ${preferences.user_id}, chat ${chatId}${username ? `, username: ${username}` : ""}`,
    );

    return {
      success: true,
      message:
        "✅ Telegram успешно привязан! Теперь вы будете получать уведомления о снижении цен.",
    };
  }
}
