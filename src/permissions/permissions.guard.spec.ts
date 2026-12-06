import { ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Action } from './decorators/action.decorator';
import { Form } from './decorators/form.decorator';
import { ResolvedPermission } from './permission.types';
import { PermissionsGuard } from './permissions.guard';
import { PermissionsService } from './permissions.service';

@Form('employees')
class EmployeesStub {
  @Action('view')
  list() {}

  @Action('delete')
  remove() {}

  unannotated() {}
}

function permission(overrides: Partial<ResolvedPermission['actions']> = {}): ResolvedPermission {
  return {
    form: 'employees',
    fields: ['name', 'salary'],
    actions: { view: true, create: false, edit: false, delete: false, ...overrides },
    visibleFields: ['name'],
    hiddenFields: ['salary'],
    writableFields: [],
  };
}

function contextFor(handler: () => void, request: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => EmployeesStub,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

describe('PermissionsGuard', () => {
  const getForRole = jest.fn();
  let guard: PermissionsGuard;
  const stub = EmployeesStub.prototype;

  beforeEach(() => {
    getForRole.mockReset();
    guard = new PermissionsGuard(new Reflector(), { getForRole } as unknown as PermissionsService);
  });

  it('allows an action the role has and exposes the permission on the request', async () => {
    const resolved = permission();
    getForRole.mockResolvedValue(resolved);
    const request: Record<string, unknown> = { user: { id: 1, username: 'v', role: 'viewer' } };

    await expect(guard.canActivate(contextFor(stub.list, request))).resolves.toBe(true);
    expect(getForRole).toHaveBeenCalledWith('viewer', 'employees');
    expect(request.permission).toBe(resolved);
  });

  it('rejects an action the role lacks', async () => {
    getForRole.mockResolvedValue(permission({ delete: false }));
    const request = { user: { id: 1, username: 'v', role: 'viewer' } };

    await expect(guard.canActivate(contextFor(stub.remove, request))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('rejects when the role has no permission row at all', async () => {
    getForRole.mockResolvedValue(
      permission({ view: false, create: false, edit: false, delete: false }),
    );
    const request = { user: { id: 2, username: 'x', role: 'ghost' } };

    await expect(guard.canActivate(contextFor(stub.list, request))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('fails closed when the route has no @Action metadata', async () => {
    const request = { user: { id: 1, username: 'a', role: 'admin' } };

    await expect(guard.canActivate(contextFor(stub.unannotated, request))).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(getForRole).not.toHaveBeenCalled();
  });

  it('rejects requests without an authenticated user', async () => {
    await expect(guard.canActivate(contextFor(stub.list, {}))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
