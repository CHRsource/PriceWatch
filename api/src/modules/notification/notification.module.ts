import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConfigModule } from "@nestjs/config";
import { NotificationController } from "./notification.controller";
import { NotificationService } from "./notification.service";
import { Notification, NotificationPreferences } from "./entities";
import { EmailService, TelegramService } from "./services";
import { User } from "../user/entities/user.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, NotificationPreferences, User]),
    ConfigModule,
  ],
  controllers: [NotificationController],
  providers: [NotificationService, EmailService, TelegramService],
  exports: [NotificationService, EmailService, TelegramService],
})
export class NotificationModule {}
