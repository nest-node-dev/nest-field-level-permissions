import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ACTION_KEY } from './decorators/action.decorator';
import { FORM_KEY } from './decorators/form.decorator';
import { ActionType, PermissionRequest } from './permission.types';
import { PermissionsService } from './permissions.service';

/**
 * Checks the @Form/@Action pair of the route against the permissions table for the
 * caller's role. Must run after the JWT guard so request.user is populated.
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly permissions: PermissionsService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    const form = this.reflector.getAllAndOverride<string | undefined>(FORM_KEY, targets);
    const action = this.reflector.getAllAndOverride<ActionType | undefined>(ACTION_KEY, targets);

    // A guarded route without metadata is a coding mistake; fail closed.
    if (!form || !action) {
      throw new ForbiddenException('Route is missing @Form or @Action metadata');
    }

    const request = context.switchToHttp().getRequest<PermissionRequest>();
    if (!request.user) {
      throw new UnauthorizedException();
    }

    const permission = await this.permissions.getForRole(request.user.role, form);
    if (!permission.actions[action]) {
      throw new ForbiddenException(`Role '${request.user.role}' may not ${action} ${form}`);
    }

    request.permission = permission;
    return true;
  }
}
