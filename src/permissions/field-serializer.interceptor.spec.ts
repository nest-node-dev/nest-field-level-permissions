import { CallHandler, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import { Action } from './decorators/action.decorator';
import { FieldSerializerInterceptor } from './field-serializer.interceptor';
import { findForbiddenFields, stripFields } from './field-filter';
import { ResolvedPermission } from './permission.types';
import { WritableFieldsInterceptor } from './writable-fields.interceptor';

const viewerPermission: ResolvedPermission = {
  form: 'employees',
  fields: ['name', 'email', 'salary', 'ssn'],
  actions: { view: true, create: false, edit: false, delete: false },
  visibleFields: ['name', 'email'],
  hiddenFields: ['salary', 'ssn'],
  writableFields: [],
};

const hrPermission: ResolvedPermission = {
  form: 'employees',
  fields: ['name', 'email', 'salary', 'ssn'],
  actions: { view: true, create: true, edit: true, delete: false },
  visibleFields: ['name', 'email', 'salary', 'ssn'],
  hiddenFields: [],
  writableFields: ['name', 'email', 'ssn'],
};

function contextWith(request: Record<string, unknown>, handler: () => void = () => {}) {
  return {
    getHandler: () => handler,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

const handlerOf = (data: unknown): CallHandler => ({ handle: () => of(data) });

describe('stripFields', () => {
  it('removes hidden keys from objects and arrays', () => {
    const row = { id: 1, name: 'A', salary: 10, ssn: '900-00-0001' };
    expect(stripFields(row, ['salary', 'ssn'])).toEqual({ id: 1, name: 'A' });
    expect(stripFields([row, row], ['ssn'])).toEqual([
      { id: 1, name: 'A', salary: 10 },
      { id: 1, name: 'A', salary: 10 },
    ]);
  });

  it('does not mutate the input and passes primitives through', () => {
    const row = { name: 'A', salary: 10 };
    stripFields(row, ['salary']);
    expect(row).toEqual({ name: 'A', salary: 10 });
    expect(stripFields(null, ['x'])).toBeNull();
    expect(stripFields('text', ['x'])).toBe('text');
  });
});

describe('FieldSerializerInterceptor', () => {
  const interceptor = new FieldSerializerInterceptor();

  it('strips the fields hidden for the caller', async () => {
    const data = [{ id: 1, name: 'A', email: 'a@example.com', salary: 10, ssn: '900-00-0001' }];
    const ctx = contextWith({ permission: viewerPermission });

    const result = await lastValueFrom(interceptor.intercept(ctx, handlerOf(data)));

    expect(result).toEqual([{ id: 1, name: 'A', email: 'a@example.com' }]);
  });

  it('keeps everything when nothing is hidden', async () => {
    const data = { id: 1, name: 'A', salary: 10 };
    const ctx = contextWith({ permission: hrPermission });

    await expect(lastValueFrom(interceptor.intercept(ctx, handlerOf(data)))).resolves.toEqual(data);
  });
});

describe('findForbiddenFields', () => {
  it('lists form fields the role cannot write and ignores unknown keys', () => {
    const body = { name: 'A', salary: 99, ssn: '900-00-0001', extra: true };
    expect(findForbiddenFields(body, hrPermission)).toEqual(['salary']);
  });

  it('handles non-object bodies', () => {
    expect(findForbiddenFields(undefined, hrPermission)).toEqual([]);
    expect(findForbiddenFields([], hrPermission)).toEqual([]);
  });
});

describe('WritableFieldsInterceptor', () => {
  class Handlers {
    @Action('edit')
    edit() {}

    @Action('view')
    view() {}
  }
  const interceptor = new WritableFieldsInterceptor(new Reflector());
  const next = handlerOf('ok');

  it('throws 403 naming the offending fields', () => {
    const ctx = contextWith(
      { permission: hrPermission, body: { name: 'A', salary: 1 } },
      Handlers.prototype.edit,
    );

    let thrown: unknown;
    try {
      interceptor.intercept(ctx, next);
    } catch (err) {
      thrown = err;
    }

    expect(thrown).toBeInstanceOf(ForbiddenException);
    expect((thrown as ForbiddenException).getResponse()).toMatchObject({
      statusCode: 403,
      fields: ['salary'],
    });
  });

  it('lets writable fields through', async () => {
    const ctx = contextWith(
      { permission: hrPermission, body: { name: 'A', email: 'a@example.com' } },
      Handlers.prototype.edit,
    );

    await expect(lastValueFrom(interceptor.intercept(ctx, next))).resolves.toBe('ok');
  });

  it('does not inspect the body for read actions', async () => {
    const ctx = contextWith(
      { permission: viewerPermission, body: { salary: 1 } },
      Handlers.prototype.view,
    );

    await expect(lastValueFrom(interceptor.intercept(ctx, next))).resolves.toBe('ok');
  });
});
