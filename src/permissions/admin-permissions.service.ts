import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FormEntity, PermissionEntity, RoleEntity } from '../database/entities';
import { UpsertPermissionDto } from './dto/upsert-permission.dto';
import { PermissionsService } from './permissions.service';

@Injectable()
export class AdminPermissionsService {
  constructor(
    @InjectRepository(RoleEntity) private readonly roles: Repository<RoleEntity>,
    @InjectRepository(FormEntity) private readonly forms: Repository<FormEntity>,
    @InjectRepository(PermissionEntity) private readonly permissions: Repository<PermissionEntity>,
    private readonly cache: PermissionsService,
  ) {}

  listRoles() {
    return this.roles.find({ order: { id: 'ASC' } });
  }

  listForms() {
    return this.forms.find({ order: { id: 'ASC' } });
  }

  async list(role?: string) {
    const rows = await this.permissions.find({
      where: role ? { role: { name: role } } : {},
      order: { id: 'ASC' },
    });
    return rows.map(toView);
  }

  async upsert(dto: UpsertPermissionDto) {
    const [role, form] = await Promise.all([
      this.roles.findOne({ where: { name: dto.role } }),
      this.forms.findOne({ where: { key: dto.form } }),
    ]);
    if (!role) throw new NotFoundException(`Unknown role '${dto.role}'`);
    if (!form) throw new NotFoundException(`Unknown form '${dto.form}'`);

    const allowedFields = dto.allowedFields ?? null;
    const hiddenFields = dto.hiddenFields ?? [];
    const unknown = [...(allowedFields ?? []), ...hiddenFields].filter(
      (field) => !form.fields.includes(field),
    );
    if (unknown.length > 0) {
      throw new BadRequestException(
        `Unknown field(s) for form '${form.key}': ${[...new Set(unknown)].join(', ')}`,
      );
    }

    const row =
      (await this.permissions.findOne({ where: { roleId: role.id, formId: form.id } })) ??
      this.permissions.create({ roleId: role.id, formId: form.id });

    row.role = role;
    row.form = form;
    row.canView = dto.canView ?? false;
    row.canCreate = dto.canCreate ?? false;
    row.canEdit = dto.canEdit ?? false;
    row.canDelete = dto.canDelete ?? false;
    row.allowedFields = allowedFields;
    row.hiddenFields = hiddenFields;

    const saved = await this.permissions.save(row);
    this.cache.invalidate();
    return toView(saved);
  }

  async remove(id: number) {
    const row = await this.permissions.findOne({ where: { id } });
    if (!row) throw new NotFoundException(`Permission ${id} not found`);
    await this.permissions.remove(row);
    this.cache.invalidate();
    return { deleted: true };
  }
}

function toView(p: PermissionEntity) {
  return {
    id: p.id,
    role: p.role.name,
    form: p.form.key,
    canView: p.canView,
    canCreate: p.canCreate,
    canEdit: p.canEdit,
    canDelete: p.canDelete,
    allowedFields: p.allowedFields,
    hiddenFields: p.hiddenFields,
  };
}
