import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Purchase } from './purchase.entity';
import { InventoryItem } from '../inventory/inventory.entity';
import { ItemVariation } from '../inventory/item-variation.entity';

@Entity()
export class PurchaseItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Purchase, purchase => purchase.items)
  purchase: Purchase;

  @Column()
  purchaseId: number;

  @ManyToOne(() => InventoryItem, { eager: true })
  inventoryItem: InventoryItem;

  @Column()
  inventoryItemId: number;

  // Optional: which variation was purchased
  @ManyToOne(() => ItemVariation, { nullable: true, eager: true })
  variation: ItemVariation;

  @Column({ nullable: true })
  variationId: number;

  @Column({ type: 'integer' })
  quantity: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: number;
}
