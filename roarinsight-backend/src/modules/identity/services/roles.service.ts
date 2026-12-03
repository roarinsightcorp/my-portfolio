import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { RoleType } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { PermissionRepository } from '../repositories/permission.repository';
import { RoleRepository } from '../repositories/role.repository';
import { UserRoleRepository } from '../repositories/user-role.repository';

@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly roleRepository: RoleRepository,
    private readonly permissionRepository: PermissionRepository,
    private readonly userRoleRepository: UserRoleRepository,
  ) {}

  async listRoles() {
    return this.prisma.role.findMany({
      where: { deletedAt: null },
      orderBy: { priority: 'desc' },
      include: {
        permissions: {
          where: { deletedAt: null },
          include: { permission: true },
        },
      },
    });
  }

  async listPermissions() {
    return this.permissionRepository.findAll();
  }

  async createRole(input: {
    name: string;
    description?: string;
    priority?: number;
  }) {
    const existing = await this.roleRepository.findByName(input.name);
    if (existing) {
      throw new ConflictException(`Role "${input.name}" already exists.`);
    }
    return this.roleRepository.create({
      name: input.name.toUpperCase(),
      description: input.description,
      priority: input.priority ?? 100,
      roleType: RoleType.CUSTOM,
    });
  }

  async assignPermissionsToRole(roleId: string, permissionIds: string[]) {
    const role = await this.roleRepository.findById(roleId);
    if (!role || role.deletedAt) {
      throw new NotFoundException('Role not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.rolePermission.updateMany({
        where: { roleId, deletedAt: null },
        data: { deletedAt: new Date() },
      });

      for (const permissionId of permissionIds) {
        await tx.rolePermission.upsert({
          where: { roleId_permissionId: { roleId, permissionId } },
          update: { deletedAt: null },
          create: { roleId, permissionId },
        });
      }
    });

    return this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          where: { deletedAt: null },
          include: { permission: true },
        },
      },
    });
  }

  async assignRolesToUser(userId: string, roleIds: string[], assignedBy?: string) {
    return this.userRoleRepository.replaceRoles(userId, roleIds, assignedBy);
  }
}
