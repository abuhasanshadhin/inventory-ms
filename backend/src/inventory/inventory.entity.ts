import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { Category } from "../category/category.entity";
import { Supplier } from "../supplier/supplier.entity";
import { Warehouse } from "../warehouse/warehouse.entity";
import { ItemVariation } from "./item-variation.entity";

@Entity()
export class InventoryItem {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description: string;

  @Column({ unique: true })
  sku: string;

  @Column({ nullable: true })
  barcode: string;

  // Selling price (what customer pays)
  @Column({ type: "decimal", precision: 10, scale: 2 })
  price: number;

  // Weighted average cost price (what we pay to vendor)
  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  costPrice: number;

  // Last purchase price (for reference)
  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  lastPurchasePrice: number;

  @Column({ type: "integer", default: 0 })
  quantity: number;

  @Column({ type: "integer", default: 10 })
  reorderLevel: number;

  // Whether this item has variations
  @Column({ default: false })
  hasVariations: boolean;

  @OneToMany(() => ItemVariation, (variation) => variation.inventoryItem, {
    eager: true,
  })
  variations: ItemVariation[];

  @ManyToOne(() => Category, (category) => category.items, { eager: true })
  category: Category;

  @Column({ nullable: true })
  categoryId: number;

  @ManyToOne(() => Category, {
    eager: true,
    nullable: true,
    onDelete: "SET NULL",
  })
  subcategory: Category;

  @Column({ nullable: true })
  subcategoryId: number;

  @ManyToOne(() => Supplier, (supplier) => supplier.items, { eager: true })
  supplier: Supplier;

  @Column({ nullable: true })
  supplierId: number;

  @ManyToOne(() => Warehouse, (w) => w.items, { nullable: true, onDelete: "SET NULL" })
  warehouse: Warehouse;

  @Column({ nullable: true })
  warehouseId: number;

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @Column({ default: "active" })
  status: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
