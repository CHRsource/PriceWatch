import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("domains")
export class Domain {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ unique: true })
  domain!: string;

  @Column({
    type: "enum",
    enum: ["ok", "throttled", "disabled"],
    default: "ok",
  })
  status!: "ok" | "throttled" | "disabled";

  @Column({ type: "float", default: 0 })
  error_rate_1h!: number;

  @Column({ type: "int", default: 0 })
  avg_latency_ms!: number;

  @Column({ nullable: true })
  last_error?: string;

  @Column({ default: 0 })
  backoff_level!: number;

  @CreateDateColumn()
  created_at!: Date;

  @UpdateDateColumn()
  updated_at!: Date;

  constructor(partial?: Partial<Domain>) {
    if (partial) Object.assign(this, partial);
  }
}
