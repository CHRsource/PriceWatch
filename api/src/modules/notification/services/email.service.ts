import { Injectable, Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import * as nodemailer from "nodemailer";
import { Transporter } from "nodemailer";

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private transporter: Transporter;

  constructor(private readonly configService: ConfigService) {
    this.initializeTransporter();
  }

  private initializeTransporter() {
    const smtpHost = this.configService.get<string>("SMTP_HOST");
    const smtpPort = this.configService.get<number>("SMTP_PORT");
    const smtpUser = this.configService.get<string>("SMTP_USER");
    const smtpPassword = this.configService.get<string>("SMTP_PASSWORD");

    if (!smtpHost || !smtpUser || !smtpPassword) {
      this.logger.warn(
        "SMTP configuration is incomplete. Email sending will be disabled.",
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // true for 465, false for other ports
      auth: {
        user: smtpUser,
        pass: smtpPassword,
      },
    });

    this.logger.log(`Email service initialized with SMTP host: ${smtpHost}`);
  }

  async sendEmail(to: string, subject: string, html: string): Promise<void> {
    if (!this.transporter) {
      this.logger.warn("Email transporter not initialized. Skipping email.");
      return;
    }

    try {
      const from = this.configService.get<string>(
        "SMTP_FROM",
        "PriceWatch <noreply@pricewatch.com>",
      );

      const info = await this.transporter.sendMail({
        from,
        to,
        subject,
        html,
      });

      this.logger.log(`Email sent to ${to}: ${info.messageId}`);
    } catch (error) {
      this.logger.error(`Failed to send email to ${to}:`, error);
      throw error;
    }
  }

  async sendVerificationCode(email: string, code: string): Promise<void> {
    const subject = "PriceWatch - Код подтверждения email";
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .code { font-size: 32px; font-weight: bold; color: #007bff; text-align: center; padding: 20px; background: white; border-radius: 5px; margin: 20px 0; letter-spacing: 5px; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>PriceWatch</h1>
            </div>
            <div class="content">
              <h2>Подтверждение email</h2>
              <p>Вы запросили подтверждение email адреса для получения уведомлений.</p>
              <p>Ваш код подтверждения:</p>
              <div class="code">${code}</div>
              <p>Код действителен в течение 15 минут.</p>
              <p>Если вы не запрашивали этот код, просто проигнорируйте это письмо.</p>
            </div>
            <div class="footer">
              <p>© 2025 PriceWatch. Все права защищены.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendPriceAlert(
    email: string,
    productTitle: string,
    productUrl: string,
    oldPrice: { value: number; currency: string },
    newPrice: { value: number; currency: string },
  ): Promise<void> {
    const subject = `PriceWatch - Цена снизилась: ${productTitle}`;
    const priceChange = oldPrice.value - newPrice.value;
    const percentChange = ((priceChange / oldPrice.value) * 100).toFixed(1);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #28a745; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .price-box { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; }
            .old-price { text-decoration: line-through; color: #999; font-size: 18px; }
            .new-price { color: #28a745; font-size: 32px; font-weight: bold; }
            .savings { color: #28a745; font-size: 18px; font-weight: bold; }
            .button { display: inline-block; padding: 12px 24px; background: #007bff; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Цена снизилась!</h1>
            </div>
            <div class="content">
              <h2>${productTitle}</h2>
              <div class="price-box">
                <p class="old-price">Было: ${oldPrice.value.toLocaleString()} ${oldPrice.currency}</p>
                <p class="new-price">Стало: ${newPrice.value.toLocaleString()} ${newPrice.currency}</p>
                <p class="savings">Экономия: ${priceChange.toLocaleString()} ${newPrice.currency} (-${percentChange}%)</p>
              </div>
              <a href="${productUrl}" class="button">Перейти к товару</a>
            </div>
            <div class="footer">
              <p>© 2025 PriceWatch. Все права защищены.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }

  async sendTestNotification(email: string): Promise<void> {
    const subject = "PriceWatch - Тестовое уведомление";
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #007bff; color: white; padding: 20px; text-align: center; }
            .content { padding: 20px; background: #f9f9f9; }
            .footer { text-align: center; padding: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>PriceWatch</h1>
            </div>
            <div class="content">
              <h2>Тестовое уведомление</h2>
              <p>Это тестовое уведомление от PriceWatch.</p>
              <p>Если вы получили это письмо, значит email уведомления настроены правильно! ✅</p>
            </div>
            <div class="footer">
              <p>© 2025 PriceWatch. Все права защищены.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    await this.sendEmail(email, subject, html);
  }
}
