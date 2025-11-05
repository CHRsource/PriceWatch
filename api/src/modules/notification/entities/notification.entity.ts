import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { User } from "../../user/entities/user.entity";

export enum NotificationChannel {
  EMAIL = "email",
  TELEGRAM = "telegram",
}

export enum NotificationStatus {
  PENDING = "pending",
  SENT = "sent",
  FAILED = "failed",
}

@Entity("notifications")
export class Notification {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid" })
  user_id: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "uuid", nullable: true })
  watch_item_id?: string;

  @Column({
    type: "enum",
    enum: NotificationChannel,
  })
  channel: NotificationChannel;

  @Column({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.PENDING,
  })
  status: NotificationStatus;

  @Column()
  subject: string;

  @Column({ type: "text" })
  body: string;

  @Column({ type: "jsonb", nullable: true })
  payload?: {
    title?: string;
    url?: string;
    old_price?: { value: number; currency: string };
    new_price?: { value: number; currency: string };
    availability?: string;
  };

  @Column({ type: "text", nullable: true })
  error_text?: string;

  @Column({ type: "timestamp", nullable: true })
  sent_at?: Date;

  @CreateDateColumn()
  created_at: Date;
}
