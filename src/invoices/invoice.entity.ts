import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export const INVOICE_STATUSES = ['draft', 'sent', 'paid'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

@Entity('invoices')
export class InvoiceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  number: string;

  @Column()
  customer: string;

  @Column('float')
  amount: number;

  @Column({ default: 'draft' })
  status: InvoiceStatus;

  @Column({ type: 'text', nullable: true })
  internalNotes: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
