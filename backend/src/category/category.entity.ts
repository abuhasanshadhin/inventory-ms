import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn } from 'typeorm';
import { InventoryItem } from '../inventory/inventory.entity';

@Entity()
export class Category {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ nullable: true })
  description: string;

  @OneToMany(() => InventoryItem, item => item.category)
  items: InventoryItem[];

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @CreateDateColumn()
  createdAt: Date;
}
