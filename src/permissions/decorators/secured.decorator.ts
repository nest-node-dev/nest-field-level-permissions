import { applyDecorators, UseGuards, UseInterceptors } from '@nestjs/common';
import { ApiBearerAuth, ApiForbiddenResponse, ApiUnauthorizedResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { FieldSerializerInterceptor } from '../field-serializer.interceptor';
import { PermissionsGuard } from '../permissions.guard';
import { WritableFieldsInterceptor } from '../writable-fields.interceptor';

/**
 * Applies the whole access control stack: JWT auth, form/action check,
 * write-field check on input and hidden-field stripping on output.
 */
export const Secured = () =>
  applyDecorators(
    UseGuards(JwtAuthGuard, PermissionsGuard),
    UseInterceptors(WritableFieldsInterceptor, FieldSerializerInterceptor),
    ApiBearerAuth(),
    ApiUnauthorizedResponse({ description: 'Missing or invalid token' }),
    ApiForbiddenResponse({ description: 'Action or written field not permitted for the role' }),
  );
