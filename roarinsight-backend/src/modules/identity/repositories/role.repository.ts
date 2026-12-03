// src/modules/repositories/role.repository.ts

import { Injectable } from '@nestjs/common';
import { Prisma, RoleType } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class RoleRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find all roles
   */
  async findAll() {
    return this.prisma.role.findMany({
      where: {
        deletedAt: null,
      },
      orderBy: {
        priority: 'asc',
      },
    });
  }

  /**
   * Find role by ID
   */
  async findById(id: string) {
    return this.prisma.role.findUnique({
      where: { id },
    });
  }

  /**
   * Find role by name
   */
  async findByName(name: string) {
    return this.prisma.role.findUnique({
      where: { name },
    });
  }

  /**
     * Check if role exists
     */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.role.count({
        where: { id },
    });

    return count > 0;
    }

    /**
     * Find default role
     */
  async findDefaultRole() {
    return this.prisma.role.findFirst({
        where: {
        isDefault: true,
        deletedAt: null,
        },
    });
    }

    /**
     * Find all system roles
     */
  async findSystemRoles() {
    return this.prisma.role.findMany({
        where: {
        roleType: RoleType.SYSTEM,
        deletedAt: null,
        },
        orderBy: {
        priority: 'asc',
        },
    });
    }

    /**
     * Find all custom roles
     */
  async findCustomRoles() {
    return this.prisma.role.findMany({
        where: {
        roleType: RoleType.CUSTOM,
        deletedAt: null,
        },
        orderBy: {
        priority: 'asc',
        },
    });
    }

    /**
     * Find role with assigned users
     */
  async findWithUsers(id: string) {
    return this.prisma.role.findUnique({
        where: { id },
        include: {
        users: {
            include: {
            user: true,
            },
        },
        },
    });
    }

    /**
     * Find many roles
     */
  async findMany(args?: Prisma.RoleFindManyArgs) {
    return this.prisma.role.findMany(args);
    }

    /**
     * Paginated roles
     */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.RoleWhereInput,
    orderBy?: Prisma.RoleOrderByWithRelationInput,
    ) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
        this.prisma.role.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        }),
        this.prisma.role.count({
        where,
        }),
    ]);

    return {
        data,
        meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        },
    };
    }

  /**
   * Create role
   */
  async create(data: Prisma.RoleCreateInput) {
    return this.prisma.role.create({
      data,
    });
  }

  /**
   * Update role
   */
  async update(
    id: string,
    data: Prisma.RoleUpdateInput,
  ) {
    return this.prisma.role.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete role
   */
  async delete(id: string) {
    return this.prisma.role.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
     * Restore soft deleted role
     */
  async restore(id: string) {
    return this.prisma.role.update({
        where: { id },
        data: {
        deletedAt: null,
        },
    });
    }

    /**
     * Change role priority
     */
  async changePriority(
    id: string,
    priority: number,
    ) {
    return this.prisma.role.update({
        where: { id },
        data: {
        priority,
        },
    });
    }

    /**
     * Set or unset default role
     */
  async setDefault(
    id: string,
    isDefault = true,
    ) {
    return this.prisma.$transaction(async (tx) => {
        if (isDefault) {
        await tx.role.updateMany({
            where: {
            isDefault: true,
            },
            data: {
            isDefault: false,
            },
        });
        }

        return tx.role.update({
        where: { id },
        data: {
            isDefault,
        },
        });
    });
    }

  /**
   * Assign permissions to role
   */
  async assignPermissions(
    roleId: string,
    permissionIds: string[],
  ) {
    return this.prisma.role.update({
      where: { id: roleId },
      data: {
        permissions: {
          createMany: {
            data: permissionIds.map(permissionId => ({
              permissionId,
            })),
            skipDuplicates: true,
          },
        },
      },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }

  /**
   * Remove permissions from role
   */
  async removePermissions(
    roleId: string,
    permissionIds: string[],
  ) {
    await this.prisma.rolePermission.deleteMany({
      where: {
        roleId,
        permissionId: {
          in: permissionIds,
        },
      },
    });

    return this.findPermissions(roleId);
  }

  /**
   * Find permissions assigned to a role
   */
  async findPermissions(roleId: string) {
    return this.prisma.role.findUnique({
      where: { id: roleId },
      include: {
        permissions: {
          include: {
            permission: true,
          },
        },
      },
    });
  }
    /**
     * Count users assigned to a role
     */
  async countUsers(roleId: string): Promise<number> {
    return this.prisma.userRole.count({
        where: {
        roleId,
        },
    });
    }
}