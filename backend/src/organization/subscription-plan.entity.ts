import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class SubscriptionPlan {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  slug: string;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceMonthly: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  priceYearly: number;

  @Column({ default: 1 })
  maxUsers: number;

  @Column({ default: 100 })
  maxProducts: number;

  @Column({ default: true })
  hasPurchaseModule: boolean;

  @Column({ default: true })
  hasSaleModule: boolean;

  @Column({ default: false })
  hasAdvancedReports: boolean;

  @Column({ default: false })
  hasApiAccess: boolean;

  @Column({ default: false })
  hasWarehouseModule: boolean;

  @Column({ default: 0 })
  sortOrder: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
