import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { WatchItem } from "./watch-item.entity";

@Entity("snapshots")
export class Snapshot {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  watch_item_id: string;

  @Column({ type: "varchar", length: 10 })
  type: "html" | "png";

  @Column({ type: "varchar", length: 500 })
  storage_path: string;

  @Column({ type: "bigint" })
  size_bytes: string;

  @CreateDateColumn()
  created_at: Date;

  @ManyToOne(() => WatchItem, (watchItem) => watchItem.id, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "watch_item_id" })
  watch_item: WatchItem;
}
