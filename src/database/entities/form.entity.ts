import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** A protected resource ("screen") such as employees or invoices. */
@Entity('forms')
export class FormEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  key: string;

  @Column()
  label: string;

  /** Every field the form exposes. Permissions are expressed relative to this list. */
  @Column('simple-json')
  fields: string[];
}
