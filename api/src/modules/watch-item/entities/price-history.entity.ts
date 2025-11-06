import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from "typeorm";
import { WatchItem } from "./watch-item.entity";

@Entity("price_history")
@Unique(["watch_item_id", "checked_at"])
export class PriceHistory {
  @PrimaryGeneratedColumn("increment", { type: "bigint" })
  id: string;

  @Column()
  watch_item_id: string;

  @Column({ type: "decimal", precision: 12, scale: 2, nullable: true })
  price?: number;

  @Column({ type: "char", length: 3, nullable: true })
  currency?: string;

  @Column({ type: "boolean", default: true })
  in_stock: boolean;

  @Column({ type: "varchar", length: 500, nullable: true })
  snapshot_path?: string;

  @Column({ type: "text", nullable: true })
  error_message?: string;

  @Column({ type: "text", nullable: true })
  product_name?: string;

  @CreateDateColumn()
  checked_at: Date;

  // Связи
  @ManyToOne(() => WatchItem, (watchItem) => watchItem.price_history, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "watch_item_id" })
  watch_item: WatchItem;
}
