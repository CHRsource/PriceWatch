import {
  Entity,
  Column,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { SelectorsSource } from '../enums';

@Entity('source_rules')
export class SourceRule {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  domain: string;

  @Column('jsonb')
  price_selectors: string[];

  @Column('jsonb', { nullable: true })
  availability_selectors?: string[];

  @Column({ type: 'varchar', length: 10, nullable: true })
  currency_hint?: string;

  @Column({ type: 'varchar', length: 20, default: SelectorsSource.MANUAL })
  selectors_source: SelectorsSource;

  @Column({ type: 'decimal', precision: 3, scale: 2, nullable: true })
  llm_confidence?: number;

  @Column({ type: 'varchar', length: 50, nullable: true })
  llm_model_version?: string;

  @Column({ type: 'boolean', default: true })
  enabled: boolean;

  @UpdateDateColumn()
  updated_at: Date;
}
