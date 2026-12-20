import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { RoleName } from '../../auth/auth.constants.js';
import type { AuthenticatedUser } from '../../auth/auth.types.js';
import { CurrentUser } from '../../auth/decorators/current-user.decorator.js';
import { RequirePermissions } from '../../auth/decorators/permissions.decorator.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { AssignOrganizerOrganizationDto } from './dto/assign-organizer-organization.dto.js';
import { CreateOrganizerDto } from './dto/create-organizer.dto.js';
import { OrganizersService } from './organizers.service.js';

@Controller('admin/organizers')
@Roles(RoleName.SUPER_ADMIN)
@RequirePermissions('organizers:manage')
export class OrganizersController {
  constructor(private readonly organizersService: OrganizersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body() dto: CreateOrganizerDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.organizersService.create(dto, actor);
  }

  @Post(':userId/organizations')
  @HttpCode(HttpStatus.OK)
  assignOrganization(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AssignOrganizerOrganizationDto,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.organizersService.assignOrganization(userId, dto, actor);
  }

  @Delete(':userId/organizations/:organizationId')
  @HttpCode(HttpStatus.OK)
  revokeOrganization(
    @Param('userId', ParseUUIDPipe) userId: string,
    @Param('organizationId', ParseUUIDPipe) organizationId: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.organizersService.revokeOrganization(
      userId,
      organizationId,
      actor,
    );
  }
}
