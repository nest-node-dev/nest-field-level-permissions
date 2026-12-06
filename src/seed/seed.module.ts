import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  FormEntity,
  PermissionEntity,
  RoleEntity,
  UserEntity,
} from '../database/entities';
import { EmployeeEntity } from '../employees/employee.entity';
import { InvoiceEntity } from '../invoices/invoice.entity';
import { SeedService } from './seed.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RoleEntity,
      FormEntity,
      PermissionEntity,
      UserEntity,
      EmployeeEntity,
      InvoiceEntity,
    ]),
  ],
  providers: [SeedService],
})
export class SeedModule {}
