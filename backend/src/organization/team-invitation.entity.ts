import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class TeamInvitation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  organizationId: number;

  @Column()
  email: string;

  @Column({ default: 'staff' })
  role: string;

  @Column()
  invitedById: number;

  @Column()
  token: string;

  @Column({ default: 'pending' })
  status: string;

  @Column()
  expiresAt: Date;

  @CreateDateColumn()
  createdAt: Date;
}
