import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from "typeorm";
import { User } from "../../../common/entities/user.entity";
import { PriceHistory } from "./price-history.entity";
import { Notification } from "../../../common/entities/notification.entity";
import { ThresholdMode, WatchItemStatus } from "../../../common/enums";

@Entity("watch_items")
export class WatchItem {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  user_id: string;

  @Column("text")
  url: string;

  @Column()
  domain: string;

  @Column({
    type: "varchar",
    length: 20,
  })
  threshold_mode: ThresholdMode;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  threshold_value?: number;

  @Column({ type: "char", length: 3, nullable: true })
  threshold_currency?: string;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  threshold_percent?: number;

  @Column({ type: "int", default: 60 })
  check_interval_min: number;

  @Column({ type: "varchar", length: 20, default: WatchItemStatus.ACTIVE })
  status: WatchItemStatus;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  reference_price?: number;

  @Column({ type: "timestamp", nullable: true })
  reference_price_updated_at?: Date;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ type: "timestamp", nullable: true })
  last_checked_at?: Date;

  @Column({ type: "text", nullable: true })
  product_name?: string;

  // Связи
  @ManyToOne(() => User, (user) => user.watch_items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @OneToMany(() => PriceHistory, (priceHistory) => priceHistory.watch_item)
  price_history: PriceHistory[];

  @OneToMany(() => Notification, (notification) => notification.watch_item)
  notifications: Notification[];
}
