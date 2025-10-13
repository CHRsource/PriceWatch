import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { WatchItem } from './watch-item.entity';
import { NotificationChannel, NotificationStatus } from '../enums';

@Entity('notifications')
export class Notification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  watch_item_id: string;

  @Column({ type: 'varchar', length: 20 })
  channel: NotificationChannel;

  @Column({ type: 'varchar', length: 20, default: NotificationStatus.PENDING })
  status: NotificationStatus;

  @Column({ type: 'varchar', length: 255, nullable: true })
  subject?: string;

  @Column('text')
  message: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  price_at_notification?: number;

  @Column({ type: 'decimal', precision: 12, scale: 2, nullable: true })
  previous_price?: number;

  @Column('text', { nullable: true })
  error_text?: string;

  @CreateDateColumn()
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  sent_at?: Date;

  // Связи
  @ManyToOne(() => WatchItem, (watchItem) => watchItem.notifications, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'watch_item_id' })
  watch_item: WatchItem;
}
