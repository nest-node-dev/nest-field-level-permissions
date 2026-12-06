import { ResolvedPermission } from './permission.types';

/**
 * Removes hidden keys from an object or from every object in an array.
 * Only top-level keys are inspected; values that are not plain objects pass through.
 */
export function stripFields<T>(data: T, hidden: readonly string[]): T {
  if (Array.isArray(data)) {
    return data.map((item) => stripFields(item, hidden)) as unknown as T;
  }
  if (data === null || typeof data !== 'object' || data instanceof Date || hidden.length === 0) {
    return data;
  }

  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
    if (!hidden.includes(key)) {
      result[key] = value;
    }
  }
  return result as T;
}

/**
 * Returns the body keys that belong to the form but are not writable for the role.
 * Keys the form does not know about are left for the validation pipe to reject.
 */
export function findForbiddenFields(body: unknown, permission: ResolvedPermission): string[] {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return [];
  }
  return Object.keys(body).filter(
    (key) => permission.fields.includes(key) && !permission.writableFields.includes(key),
  );
}
