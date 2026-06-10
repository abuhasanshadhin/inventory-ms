import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { InventoryItem } from './inventory.entity';

@Entity()
export class ItemVariation {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => InventoryItem, item => item.variations, { onDelete: 'CASCADE' })
  inventoryItem: InventoryItem;

  @Column()
  inventoryItemId: number;

  // e.g. "Red", "Large", "16GB RAM"
  @Column()
  name: string;

  // e.g. "SKU-001-RED"
  @Column({ unique: true })
  sku: string;

  // Variation-specific selling price (if different from parent)
  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price: number;

  // Variation-specific cost price
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  costPrice: number;

  @Column({ type: 'integer', default: 0 })
  quantity: number;

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @Column({ default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
