import { Entity, PrimaryGeneratedColumn, Column, OneToMany, CreateDateColumn } from 'typeorm';
import { InventoryItem } from '../inventory/inventory.entity';

@Entity()
export class Supplier {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  contactPerson: string;

  @Column({ nullable: true })
  email: string;

  @Column({ nullable: true })
  phone: string;

  @Column({ nullable: true })
  address: string;

  @OneToMany(() => InventoryItem, item => item.supplier)
  items: InventoryItem[];

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @CreateDateColumn()
  createdAt: Date;
}
