import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { stripFields } from './field-filter';
import { PermissionRequest } from './permission.types';

/** Removes the fields hidden for the caller's role from every response body. */
@Injectable()
export class FieldSerializerInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<PermissionRequest>();
    return next
      .handle()
      .pipe(
        map((data) =>
          request.permission ? stripFields(data, request.permission.hiddenFields) : data,
        ),
      );
  }
}
