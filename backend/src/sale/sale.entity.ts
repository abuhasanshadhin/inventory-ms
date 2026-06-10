import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { User } from '../auth/user.entity';
import { Customer } from '../customer/customer.entity';
import { SaleItem } from './sale-item.entity';

@Entity()
export class Sale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  invoiceNumber: string;

  @ManyToOne(() => Customer, { eager: true })
  customer: Customer;

  @Column()
  customerId: number;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @Column()
  userId: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  subtotal: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  discount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  tax: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalAmount: number;

  // Total cost of items sold (at cost price)
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalCost: number;

  // Profit = totalAmount - totalCost
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  profit: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  amountPaid: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  changeAmount: number;

  @Column({ default: 'cash' })
  paymentMethod: string;

  // Organization (tenant) isolation
  @Column({ nullable: true })
  organizationId: number;

  @Column({ default: 'completed' })
  status: string; // pending, completed, refunded, cancelled

  @Column({ nullable: true })
  notes: string;

  @OneToMany(() => SaleItem, item => item.sale, { cascade: true, eager: true })
  items: SaleItem[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
