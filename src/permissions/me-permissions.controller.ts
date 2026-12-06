import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionRequest } from './permission.types';
import { PermissionsService } from './permissions.service';

@ApiTags('me')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('me')
export class MePermissionsController {
  constructor(private readonly permissions: PermissionsService) {}

  @Get('permissions')
  @ApiOperation({
    summary: 'Effective permission matrix of the logged-in user',
    description:
      'Per form: which actions are allowed and which fields are visible or writable. ' +
      'Meant for clients that need to show or hide buttons and inputs.',
  })
  async myPermissions(@Req() req: PermissionRequest) {
    const user = req.user!;
    const matrix = await this.permissions.getMatrix(user.role);

    const forms: Record<string, unknown> = {};
    for (const [key, p] of matrix) {
      forms[key] = {
        actions: p.actions,
        visibleFields: p.visibleFields,
        writableFields: p.writableFields,
      };
    }
    return { user: { id: user.id, username: user.username, role: user.role }, forms };
  }
}
