import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
} from "typeorm";
import { InventoryItem } from "../inventory/inventory.entity";

@Entity()
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: false })
  name: string;

  @Column({ nullable: true })
  description: string;

  // Self-referencing parent-child for subcategories
  @ManyToOne(() => Category, (category) => category.children, {
    nullable: true,
    onDelete: "SET NULL",
  })
  parent: Category;

  @Column({ nullable: true })
  parentId: number;

  @OneToMany(() => Category, (category) => category.parent)
  children: Category[];

  @OneToMany(() => InventoryItem, (item) => item.category)
  items: InventoryItem[];

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @CreateDateColumn()
  createdAt: Date;
}
