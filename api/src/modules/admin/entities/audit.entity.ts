import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from "typeorm";

@Entity("admin_audit")
export class Audit {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  actor!: string;

  @Column()
  action!: string;

  @Column({ type: "jsonb", nullable: true })
  meta?: Record<string, any>;

  @CreateDateColumn()
  timestamp!: Date;

  constructor(partial?: Partial<Audit>) {
    if (partial) Object.assign(this, partial);
  }
}
