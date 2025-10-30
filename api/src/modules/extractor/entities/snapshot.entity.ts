import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
} from "typeorm";
import { User } from "../../../modules/user/entities/user.entity";

@Entity("snapshots")
export class Snapshot {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  url: string;

  @Column("text")
  html_content: string;

  @Column("jsonb", { nullable: true })
  extracted_data: any;

  @Column()
  user_id: string;

  @ManyToOne(() => User)
  user: User;

  @CreateDateColumn()
  created_at: Date;

  @Column({ default: false })
  is_dry_run: boolean;
}
