import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcryptjs';
import { Repository } from 'typeorm';
import { FormEntity, PermissionEntity, RoleEntity, UserEntity } from '../database/entities';
import { EmployeeEntity } from '../employees/employee.entity';
import { InvoiceEntity } from '../invoices/invoice.entity';
import {
  DEMO_EMPLOYEES,
  DEMO_INVOICES,
  DEMO_USERS,
  FORMS,
  PERMISSIONS,
  ROLES,
} from './seed-data';

/**
 * Fills an empty database with roles, forms, permissions, users and sample data.
 * Safe to run on every start: existing rows are kept so edits made through the
 * admin API survive restarts. Only the field list of each form is refreshed.
 */
@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly config: ConfigService,
    @InjectRepository(RoleEntity) private readonly roles: Repository<RoleEntity>,
    @InjectRepository(FormEntity) private readonly forms: Repository<FormEntity>,
    @InjectRepository(PermissionEntity) private readonly permissions: Repository<PermissionEntity>,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(EmployeeEntity) private readonly employees: Repository<EmployeeEntity>,
    @InjectRepository(InvoiceEntity) private readonly invoices: Repository<InvoiceEntity>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    const roles = await this.seedRoles();
    const forms = await this.seedForms();
    await this.seedPermissions(roles, forms);
    await this.seedUsers(roles);
    await this.seedSampleData();
  }

  private async seedRoles(): Promise<Map<string, RoleEntity>> {
    for (const data of ROLES) {
      if (!(await this.roles.exists({ where: { name: data.name } }))) {
        await this.roles.save(this.roles.create(data));
      }
    }
    return new Map((await this.roles.find()).map((r) => [r.name, r] as [string, RoleEntity]));
  }

  private async seedForms(): Promise<Map<string, FormEntity>> {
    for (const data of FORMS) {
      const existing = await this.forms.findOne({ where: { key: data.key } });
      await this.forms.save(existing ? Object.assign(existing, data) : this.forms.create(data));
    }
    return new Map((await this.forms.find()).map((f) => [f.key, f] as [string, FormEntity]));
  }

  private async seedPermissions(
    roles: Map<string, RoleEntity>,
    forms: Map<string, FormEntity>,
  ): Promise<void> {
    for (const seed of PERMISSIONS) {
      const role = roles.get(seed.role)!;
      const form = forms.get(seed.form)!;
      if (await this.permissions.exists({ where: { roleId: role.id, formId: form.id } })) {
        continue;
      }
      await this.permissions.save(
        this.permissions.create({
          roleId: role.id,
          formId: form.id,
          canView: seed.canView ?? false,
          canCreate: seed.canCreate ?? false,
          canEdit: seed.canEdit ?? false,
          canDelete: seed.canDelete ?? false,
          allowedFields: seed.allowedFields,
          hiddenFields: seed.hiddenFields,
        }),
      );
    }
  }

  private async seedUsers(roles: Map<string, RoleEntity>): Promise<void> {
    for (const demo of DEMO_USERS) {
      if (await this.users.exists({ where: { username: demo.username } })) {
        continue;
      }
      const password = this.config.getOrThrow<string>(demo.passwordEnv);
      await this.users.save(
        this.users.create({
          username: demo.username,
          passwordHash: await bcrypt.hash(password, 10),
          roleId: roles.get(demo.role)!.id,
        }),
      );
      this.logger.log(`Created demo user '${demo.username}'`);
    }
  }

  private async seedSampleData(): Promise<void> {
    if ((await this.employees.count()) === 0) {
      await this.employees.save(DEMO_EMPLOYEES.map((e) => this.employees.create(e)));
    }
    if ((await this.invoices.count()) === 0) {
      await this.invoices.save(DEMO_INVOICES.map((i) => this.invoices.create(i)));
    }
  }
}
