import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { User } from "../../user/entities/user.entity";

@Entity("notification_preferences")
export class NotificationPreferences {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ type: "uuid", unique: true })
  user_id: string;

  @OneToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "jsonb", default: { email: true, telegram: false } })
  channels: {
    email: boolean;
    telegram: boolean;
  };

  @Column({
    type: "jsonb",
    nullable: true,
  })
  quiet_hours?: {
    from: string; // HH:mm format
    to: string; // HH:mm format
  };

  @Column({
    type: "jsonb",
    default: { min_change_percent: 3, min_interval_hours: 6 },
  })
  anti_jitter: {
    min_change_percent: number;
    min_interval_hours: number;
  };

  @Column({ nullable: true })
  telegram_chat_id?: string;

  @Column({ nullable: true })
  telegram_link_token?: string;

  @Column({ default: false })
  telegram_verified: boolean;

  @Column({ nullable: true })
  email_verification_code?: string;

  @Column({ type: "timestamp", nullable: true })
  email_verification_sent_at?: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
