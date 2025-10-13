import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from "typeorm";
import { Exclude } from "class-transformer";
import { WatchItem } from "./watch-item.entity";

@Entity("users")
export class User {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  @Exclude() // исключить из ответов API
  password_hash: string;

  @Column({ default: "Europe/Moscow" })
  timezone: string;

  @Column({ nullable: true })
  telegram_chat_id?: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  // Связи
  @OneToMany(() => WatchItem, (watchItem) => watchItem.user)
  watch_items: WatchItem[];
}
