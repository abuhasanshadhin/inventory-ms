import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { InventoryItem } from '../inventory/inventory.entity';
import { ItemVariation } from './item-variation.entity';

@Entity()
export class InventoryBatch {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => InventoryItem, { eager: true })
  inventoryItem: InventoryItem;

  @Column()
  inventoryItemId: number;

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  // Optional: link batch to a specific variation
  @ManyToOne(() => ItemVariation, { nullable: true, onDelete: 'SET NULL' })
  variation: ItemVariation;

  @Column({ nullable: true })
  variationId: number;

  // How many units were purchased in this batch
  @Column({ type: 'integer' })
  originalQuantity: number;

  // How many units remain in this batch
  @Column({ type: 'integer' })
  remainingQuantity: number;

  // Cost price per unit for this batch
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  costPrice: number;

  // Reference to the purchase
  @Column({ nullable: true })
  purchaseId: number;

  @Column({ nullable: true })
  purchaseOrderNumber: string;

  @CreateDateColumn()
  createdAt: Date;
}
