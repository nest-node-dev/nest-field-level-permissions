import { Body, Controller, Delete, Get, Param, ParseIntPipe, Put, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AdminPermissionsService } from './admin-permissions.service';
import { Action } from './decorators/action.decorator';
import { Form } from './decorators/form.decorator';
import { Secured } from './decorators/secured.decorator';
import { UpsertPermissionDto } from './dto/upsert-permission.dto';

/** Managing permissions is itself a protected form, seeded for the admin role only. */
@ApiTags('admin')
@Secured()
@Form('permissions')
@Controller('admin')
export class AdminPermissionsController {
  constructor(private readonly admin: AdminPermissionsService) {}

  @Get('roles')
  @Action('view')
  roles() {
    return this.admin.listRoles();
  }

  @Get('forms')
  @Action('view')
  @ApiOperation({ summary: 'Forms and the fields permissions can refer to' })
  forms() {
    return this.admin.listForms();
  }

  @Get('permissions')
  @Action('view')
  @ApiQuery({ name: 'role', required: false })
  list(@Query('role') role?: string) {
    return this.admin.list(role);
  }

  @Put('permissions')
  @Action('edit')
  @ApiOperation({ summary: 'Create or replace the permission of a role for a form' })
  upsert(@Body() dto: UpsertPermissionDto) {
    return this.admin.upsert(dto);
  }

  @Delete('permissions/:id')
  @Action('delete')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.admin.remove(id);
  }
}
