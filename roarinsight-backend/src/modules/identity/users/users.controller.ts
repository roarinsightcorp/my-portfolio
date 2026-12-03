import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { UserStatus } from '../../../../generated/prisma/client';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto';
import { CurrentUser } from '../decorators/current-user.decorator';
import { Permissions } from '../decorators/permissions.decorator';
import { RolesService } from '../services/roles.service';
import { SessionsService } from '../services/sessions.service';
import { UserService } from '../services/user.service';
import { UpdateAvatarDto } from './dto/update-avatar.dto';
import { UpdatePasswordDto } from './dto/update-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';

class AssignRolesDto {
  @IsArray()
  @IsString({ each: true })
  roleIds: string[];
}

class ChangeUserStatusDto {
  @IsEnum(UserStatus)
  status: UserStatus;
}

class CreateRoleDto {
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description?: string;
}

class AssignRolePermissionsDto {
  @IsArray()
  @IsString({ each: true })
  permissionIds: string[];
}

@ApiTags('Users & RBAC')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(
    private readonly userService: UserService,
    private readonly rolesService: RolesService,
    private readonly sessionsService: SessionsService,
  ) {}

  @Get('me')
  @ApiOperation({ summary: 'Get current user account and profile' })
  getMe(@CurrentUser('id') userId: string) {
    return this.userService.getMe(userId);
  }

  @Patch('me/profile')
  @ApiOperation({ summary: 'Update current user profile' })
  updateProfile(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Patch('me/avatar')
  @ApiOperation({ summary: 'Update current user avatar' })
  updateAvatar(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdateAvatarDto,
  ) {
    return this.userService.updateAvatar(userId, dto.avatar);
  }

  @Patch('me/password')
  @ApiOperation({ summary: 'Change current user password' })
  updatePassword(
    @CurrentUser('id') userId: string,
    @Body() dto: UpdatePasswordDto,
  ) {
    return this.userService.updatePassword(
      userId,
      dto.currentPassword,
      dto.newPassword,
    );
  }

  @Get('me/sessions')
  @ApiOperation({ summary: 'List active sessions for current user' })
  mySessions(@CurrentUser('id') userId: string) {
    return this.sessionsService.findActiveByUser(userId);
  }

  @Delete('me/sessions/:sessionId')
  @ApiOperation({ summary: 'Revoke one of current user sessions' })
  revokeMySession(
    @CurrentUser('id') userId: string,
    @Param('sessionId') sessionId: string,
  ) {
    return this.sessionsService.revokeSession(sessionId, userId);
  }

  @Get()
  @Permissions('identity.users.read')
  @ApiOperation({ summary: 'List users (Admin)' })
  listUsers(@Query() query: PaginationQueryDto) {
    return this.userService.listUsers(query.page, query.limit, query.search);
  }

  @Patch(':id/status')
  @Permissions('identity.users.update')
  @ApiOperation({ summary: 'Update user status (Admin)' })
  changeStatus(@Param('id') id: string, @Body() dto: ChangeUserStatusDto) {
    return this.userService.changeUserStatus(id, dto.status);
  }

  @Patch(':id/roles')
  @Permissions('identity.roles.update')
  @ApiOperation({ summary: 'Assign roles to user (Admin)' })
  assignRoles(
    @Param('id') id: string,
    @Body() dto: AssignRolesDto,
    @CurrentUser('id') assignedBy: string,
  ) {
    return this.userService.assignRoles(id, dto.roleIds, assignedBy);
  }

  @Get('rbac/roles')
  @Permissions('identity.roles.read')
  @ApiOperation({ summary: 'List all roles and their permissions' })
  listRoles() {
    return this.rolesService.listRoles();
  }

  @Post('rbac/roles')
  @Permissions('identity.roles.create')
  @ApiOperation({ summary: 'Create a custom role' })
  createRole(@Body() dto: CreateRoleDto) {
    return this.rolesService.createRole(dto);
  }

  @Get('rbac/permissions')
  @Permissions('identity.permissions.read')
  @ApiOperation({ summary: 'List all available permissions' })
  listPermissions() {
    return this.rolesService.listPermissions();
  }

  @Patch('rbac/roles/:roleId/permissions')
  @Permissions('identity.permissions.manage')
  @ApiOperation({ summary: 'Assign permissions to a role' })
  assignPermissions(
    @Param('roleId') roleId: string,
    @Body() dto: AssignRolePermissionsDto,
  ) {
    return this.rolesService.assignPermissionsToRole(roleId, dto.permissionIds);
  }
}
