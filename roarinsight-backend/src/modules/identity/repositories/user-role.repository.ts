// src/modules/repositories/user-role.repository.ts

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class UserRoleRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Assign role to user
   */
  async assignRole(
    userId: string,
    roleId: string,
    assignedBy?: string,
  ) {
    return this.prisma.userRole.create({
      data: {
        userId,
        roleId,
        assignedBy,
      },
      include: {
        role: true,
      },
    });
  }

  /**
   * Remove role from user (soft delete)
   */
  async removeRole(
    userId: string,
    roleId: string,
  ) {
    return this.prisma.userRole.update({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Replace all user roles
   */
  async replaceRoles(
    userId: string,
    roleIds: string[],
    assignedBy?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.userRole.updateMany({
        where: {
          userId,
          deletedAt: null,
        },
        data: {
          deletedAt: new Date(),
        },
      });

      if (roleIds.length > 0) {
        await tx.userRole.createMany({
          data: roleIds.map((roleId) => ({
            userId,
            roleId,
            assignedBy,
          })),
          skipDuplicates: true,
        });
      }

      return tx.userRole.findMany({
        where: {
          userId,
          deletedAt: null,
        },
        include: {
          role: true,
        },
      });
    });
  }

  /**
   * Find roles assigned to user
   */
  async findUserRoles(userId: string) {
    return this.prisma.userRole.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      include: {
        role: true,
      },
    });
  }

  /**
   * Find users assigned to role
   */
  async findRoleUsers(roleId: string) {
    return this.prisma.userRole.findMany({
      where: {
        roleId,
        deletedAt: null,
      },
      include: {
        user: true,
      },
    });
  }

  /**
   * Find specific user-role assignment
   */
  async findByUserAndRole(
    userId: string,
    roleId: string,
  ) {
    return this.prisma.userRole.findUnique({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
    });
  }

  /**
   * Check if user has role
   */
  async hasRole(
    userId: string,
    roleId: string,
  ): Promise<boolean> {
    const count = await this.prisma.userRole.count({
      where: {
        userId,
        roleId,
        deletedAt: null,
      },
    });

    return count > 0;
  }

  /**
   * Check if assignment exists
   */
  async exists(
    userId: string,
    roleId: string,
  ): Promise<boolean> {
    const count = await this.prisma.userRole.count({
      where: {
        userId,
        roleId,
      },
    });

    return count > 0;
  }

  /**
   * Restore assignment
   */
  async restore(
    userId: string,
    roleId: string,
  ) {
    return this.prisma.userRole.update({
      where: {
        userId_roleId: {
          userId,
          roleId,
        },
      },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * Find many assignments
   */
  async findMany(
    args?: Prisma.UserRoleFindManyArgs,
  ) {
    return this.prisma.userRole.findMany(args);
  }

  /**
   * Paginated assignments
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.UserRoleWhereInput,
    orderBy?: Prisma.UserRoleOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] =
      await this.prisma.$transaction([
        this.prisma.userRole.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            user: true,
            role: true,
          },
        }),
        this.prisma.userRole.count({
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
   * Count roles assigned to user
   */
  async countUserRoles(
    userId: string,
  ): Promise<number> {
    return this.prisma.userRole.count({
      where: {
        userId,
        deletedAt: null,
      },
    });
  }

  /**
   * Count users assigned to role
   */
  async countRoleUsers(
    roleId: string,
  ): Promise<number> {
    return this.prisma.userRole.count({
      where: {
        roleId,
        deletedAt: null,
      },
    });
  }
}