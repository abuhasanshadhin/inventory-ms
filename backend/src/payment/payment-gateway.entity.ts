import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity()
export class PaymentGateway {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  slug: string; // stripe, paypal, razorpay, etc.

  @Column()
  name: string; // Display name

  @Column({ nullable: true })
  description: string;

  @Column({ nullable: true })
  icon: string; // Icon identifier for frontend

  @Column({ default: false })
  isEnabled: boolean;

  @Column({ nullable: true })
  config: string; // JSON string for gateway-specific config

  @Column({ default: 0 })
  sortOrder: number;

  @Column({ default: true })
  isActive: boolean; // Whether the gateway is available on the platform

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
