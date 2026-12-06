import { Request } from 'express';
import { AuthUser } from '../auth/auth.types';

export const ACTIONS = ['view', 'create', 'edit', 'delete'] as const;
export type ActionType = (typeof ACTIONS)[number];

/** A permission row combined with its form definition, ready for runtime checks. */
export interface ResolvedPermission {
  form: string;
  /** All fields of the form. */
  fields: string[];
  actions: Record<ActionType, boolean>;
  /** Fields that appear in responses. */
  visibleFields: string[];
  /** Fields removed from responses. */
  hiddenFields: string[];
  /** Fields the role may send on create/edit. */
  writableFields: string[];
}

export interface PermissionRequest extends Request {
  user?: AuthUser;
  /** Set by PermissionsGuard once the action has been authorised. */
  permission?: ResolvedPermission;
}
