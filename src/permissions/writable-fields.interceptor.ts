import {
  CallHandler,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { ACTION_KEY } from './decorators/action.decorator';
import { findForbiddenFields } from './field-filter';
import { ActionType, PermissionRequest } from './permission.types';

/**
 * Rejects create/edit requests that include fields the role may not write.
 * Runs before the validation pipe, so it sees the body exactly as the client sent it.
 */
@Injectable()
export class WritableFieldsInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const action = this.reflector.getAllAndOverride<ActionType | undefined>(ACTION_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (action === 'create' || action === 'edit') {
      const request = context.switchToHttp().getRequest<PermissionRequest>();
      if (!request.permission) {
        throw new ForbiddenException('Write attempted without an authorised permission');
      }

      const fields = findForbiddenFields(request.body, request.permission);
      if (fields.length > 0) {
        throw new ForbiddenException({
          statusCode: 403,
          error: 'Forbidden',
          message: `Role may not write field(s): ${fields.join(', ')}`,
          fields,
        });
      }
    }

    return next.handle();
  }
}
