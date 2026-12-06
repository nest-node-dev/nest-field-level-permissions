import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('employees')
export class EmployeeEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;

  @Column('float')
  salary: number;

  @Column()
  ssn: string;

  @Column()
  department: string;

  @CreateDateColumn()
  createdAt: Date;
}
