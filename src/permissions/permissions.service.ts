import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FormEntity, PermissionEntity } from '../database/entities';
import { ResolvedPermission } from './permission.types';
import { resolvePermission } from './resolve-permission';

interface CacheEntry {
  expiresAt: number;
  byForm: Map<string, ResolvedPermission>;
}

@Injectable()
export class PermissionsService {
  private readonly cache = new Map<string, CacheEntry>();
  private readonly ttlMs: number;

  constructor(
    @InjectRepository(FormEntity) private readonly forms: Repository<FormEntity>,
    @InjectRepository(PermissionEntity) private readonly permissions: Repository<PermissionEntity>,
    config: ConfigService,
  ) {
    this.ttlMs = Number(config.get('PERMISSION_CACHE_TTL_SECONDS', '30')) * 1000;
  }

  /** Effective permissions of a role for every form, including forms it cannot access. */
  async getMatrix(role: string): Promise<Map<string, ResolvedPermission>> {
    const cached = this.cache.get(role);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.byForm;
    }

    const [forms, rows] = await Promise.all([
      this.forms.find({ order: { id: 'ASC' } }),
      this.permissions.find({ where: { role: { name: role } } }),
    ]);
    const rowByForm = new Map<string, PermissionEntity>(rows.map((row) => [row.form.key, row]));
    const byForm = new Map<string, ResolvedPermission>(
      forms.map((form) => [form.key, resolvePermission(form, rowByForm.get(form.key))]),
    );

    this.cache.set(role, { expiresAt: Date.now() + this.ttlMs, byForm });
    return byForm;
  }

  /** Permission of a role for one form. Unknown forms resolve to no access. */
  async getForRole(role: string, formKey: string): Promise<ResolvedPermission> {
    const matrix = await this.getMatrix(role);
    return (
      matrix.get(formKey) ?? {
        form: formKey,
        fields: [],
        actions: { view: false, create: false, edit: false, delete: false },
        visibleFields: [],
        hiddenFields: [],
        writableFields: [],
      }
    );
  }

  /** Drops cached entries so the next request reads the permissions table again. */
  invalidate(): void {
    this.cache.clear();
  }
}
