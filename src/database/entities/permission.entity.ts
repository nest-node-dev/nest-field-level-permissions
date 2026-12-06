import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { FormEntity } from './form.entity';
import { RoleEntity } from './role.entity';

@Entity('permissions')
@Unique(['roleId', 'formId'])
export class PermissionEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  roleId: number;

  @Column()
  formId: number;

  @ManyToOne(() => RoleEntity, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'roleId' })
  role: RoleEntity;

  @ManyToOne(() => FormEntity, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'formId' })
  form: FormEntity;

  @Column({ default: false })
  canView: boolean;

  @Column({ default: false })
  canCreate: boolean;

  @Column({ default: false })
  canEdit: boolean;

  @Column({ default: false })
  canDelete: boolean;

  /** Fields the role may write. null means every visible field. */
  @Column('simple-json', { nullable: true })
  allowedFields: string[] | null;

  /** Fields removed from every response (and therefore never writable). */
  @Column('simple-json')
  hiddenFields: string[];
}
