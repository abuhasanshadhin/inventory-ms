import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Sale } from './sale.entity';
import { InventoryItem } from '../inventory/inventory.entity';
import { ItemVariation } from '../inventory/item-variation.entity';

@Entity()
export class SaleItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Sale, sale => sale.items)
  sale: Sale;

  @Column()
  saleId: number;

  @ManyToOne(() => InventoryItem, { eager: true })
  inventoryItem: InventoryItem;

  @Column()
  inventoryItemId: number;

  // Optional: which variation was sold
  @ManyToOne(() => ItemVariation, { nullable: true, eager: true })
  variation: ItemVariation;

  @Column({ nullable: true })
  variationId: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  // Cost price at time of sale (for profit calculation)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  costPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;

  // Profit for this line item
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  profit: number;
}
