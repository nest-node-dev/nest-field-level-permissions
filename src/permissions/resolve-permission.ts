import { FormEntity, PermissionEntity } from '../database/entities';
import { ResolvedPermission } from './permission.types';

/** Builds the runtime view of a permission. A missing row means no access at all. */
export function resolvePermission(
  form: FormEntity,
  row: PermissionEntity | undefined,
): ResolvedPermission {
  if (!row) {
    return {
      form: form.key,
      fields: form.fields,
      actions: { view: false, create: false, edit: false, delete: false },
      visibleFields: [],
      hiddenFields: [...form.fields],
      writableFields: [],
    };
  }

  const hidden = new Set(row.hiddenFields ?? []);
  const visibleFields = form.fields.filter((f) => !hidden.has(f));
  const canWrite = row.canCreate || row.canEdit;
  const candidates = row.allowedFields ?? form.fields;

  return {
    form: form.key,
    fields: form.fields,
    actions: {
      view: row.canView,
      create: row.canCreate,
      edit: row.canEdit,
      delete: row.canDelete,
    },
    visibleFields,
    hiddenFields: form.fields.filter((f) => hidden.has(f)),
    // A field the role cannot see is never writable, even if listed in allowedFields.
    writableFields: canWrite ? candidates.filter((f) => visibleFields.includes(f)) : [],
  };
}
