import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import axios from "axios";

@Injectable()
export class TelegramService {
  private readonly logger = new Logger(TelegramService.name);
  private readonly botToken: string;
  private readonly apiUrl: string;

  constructor(private readonly configService: ConfigService) {
    this.botToken = this.configService.get<string>("TELEGRAM_BOT_TOKEN", "");

    if (!this.botToken) {
      this.logger.warn(
        "TELEGRAM_BOT_TOKEN not configured. Telegram notifications will be disabled.",
      );
    } else {
      this.apiUrl = `https://api.telegram.org/bot${this.botToken}`;
      this.logger.log("Telegram service initialized");
    }
  }

  async sendMessage(chatId: string, text: string): Promise<void> {
    if (!this.botToken) {
      this.logger.warn("Telegram bot token not configured. Skipping message.");
      return;
    }

    const maxRetries = 1;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        await axios.post(
          `${this.apiUrl}/sendMessage`,
          {
            chat_id: chatId,
            text,
            parse_mode: "HTML",
          },
          {
            timeout: 5000,
          },
        );

        this.logger.log(`Telegram message sent to chat ${chatId}`);
        return;
      } catch (error) {
        lastError = error as Error;
        if (attempt < maxRetries) {
          this.logger.warn(
            `Telegram message attempt ${attempt + 1} failed, retrying...`,
          );
        }
      }
    }

    this.logger.error(
      `Failed to send Telegram message to ${chatId} after ${maxRetries + 1} attempts:`,
      lastError,
    );
    throw lastError;
  }

  async sendPriceAlert(
    chatId: string,
    productTitle: string,
    productUrl: string,
    oldPrice: { value: number; currency: string },
    newPrice: { value: number; currency: string },
  ): Promise<void> {
    const priceChange = oldPrice.value - newPrice.value;
    const percentChange = ((priceChange / oldPrice.value) * 100).toFixed(1);

    const message = `
🎉 <b>Цена снизилась!</b>

<b>${productTitle}</b>

<s>Было: ${oldPrice.value.toLocaleString()} ${oldPrice.currency}</s>
<b>Стало: ${newPrice.value.toLocaleString()} ${newPrice.currency}</b>

💰 Экономия: ${priceChange.toLocaleString()} ${newPrice.currency} (-${percentChange}%)

<a href="${productUrl}">Перейти к товару</a>
    `.trim();

    await this.sendMessage(chatId, message);
  }

  async sendTestNotification(chatId: string): Promise<void> {
    const message = `
✅ <b>Тестовое уведомление</b>

Это тестовое уведомление от PriceWatch.

Если вы получили это сообщение, значит Telegram уведомления настроены правильно!
    `.trim();

    await this.sendMessage(chatId, message);
  }

  async sendVerificationLink(
    chatId: string,
    verificationUrl: string,
  ): Promise<void> {
    const message = `
🔐 <b>Подтверждение Telegram</b>

Для подключения уведомлений через Telegram, перейдите по ссылке:

<a href="${verificationUrl}">Подтвердить аккаунт</a>

Ссылка действительна в течение 15 минут.
    `.trim();

    await this.sendMessage(chatId, message);
  }

  /**
   * Получить информацию о боте
   */
  async getBotInfo(): Promise<any> {
    if (!this.botToken) {
      throw new Error("Telegram bot token not configured");
    }

    try {
      const response = await axios.get(`${this.apiUrl}/getMe`);
      return response.data.result;
    } catch (error) {
      this.logger.error("Failed to get bot info:", error);
      throw error;
    }
  }

  /**
   * Установить webhook для получения обновлений от Telegram
   */
  async setWebhook(webhookUrl: string): Promise<void> {
    if (!this.botToken) {
      throw new Error("Telegram bot token not configured");
    }

    try {
      await axios.post(`${this.apiUrl}/setWebhook`, {
        url: webhookUrl,
      });

      this.logger.log(`Telegram webhook set to: ${webhookUrl}`);
    } catch (error) {
      this.logger.error("Failed to set webhook:", error);
      throw error;
    }
  }
}
