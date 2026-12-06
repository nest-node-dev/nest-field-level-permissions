import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FormEntity, PermissionEntity, RoleEntity } from '../database/entities';
import { AdminPermissionsController } from './admin-permissions.controller';
import { AdminPermissionsService } from './admin-permissions.service';
import { MePermissionsController } from './me-permissions.controller';
import { PermissionsService } from './permissions.service';

@Module({
  imports: [TypeOrmModule.forFeature([RoleEntity, FormEntity, PermissionEntity])],
  controllers: [MePermissionsController, AdminPermissionsController],
  providers: [PermissionsService, AdminPermissionsService],
  exports: [PermissionsService],
})
export class PermissionsModule {}
