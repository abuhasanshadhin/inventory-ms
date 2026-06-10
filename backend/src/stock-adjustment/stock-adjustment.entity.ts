import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { InventoryItem } from '../inventory/inventory.entity';
import { User } from '../auth/user.entity';

@Entity()
export class StockAdjustment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  adjustmentNumber: string;

  @ManyToOne(() => InventoryItem, { eager: true })
  inventoryItem: InventoryItem;

  @Column()
  inventoryItemId: number;

  // Positive = stock in, Negative = stock out
  @Column({ type: 'integer' })
  quantityChange: number;

  @Column({ type: 'integer' })
  previousQuantity: number;

  @Column({ type: 'integer' })
  newQuantity: number;

  @Column()
  reason: string; // damaged, expired, theft, audit_correction, return, other

  @Column({ nullable: true })
  notes: string;

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @Column()
  userId: number;

  @CreateDateColumn()
  createdAt: Date;
}
