// src/modules/repositories/permission.repository.ts

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class PermissionRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find all permissions
   */
  async findAll() {
    return this.prisma.permission.findMany({
      where: {
        deletedAt: null,
      },
      orderBy: [
        {
          resource: 'asc',
        },
        {
          action: 'asc',
        },
      ],
    });
  }

  /**
   * Find many permissions
   */
  async findMany(args?: Prisma.PermissionFindManyArgs) {
    return this.prisma.permission.findMany(args);
  }

  /**
   * Paginated permissions
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.PermissionWhereInput,
    orderBy?: Prisma.PermissionOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.permission.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.permission.count({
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
   * Find permission by ID
   */
  async findById(id: string) {
    return this.prisma.permission.findUnique({
      where: { id },
    });
  }

  /**
   * Find permissions by resource
   */
  async findByResource(resource: string) {
    return this.prisma.permission.findMany({
      where: {
        resource,
        deletedAt: null,
      },
      orderBy: {
        action: 'asc',
      },
    });
  }

  /**
   * Find permission by resource and action
   */
  async findByResourceAndAction(
    resource: string,
    action: string,
  ) {
    return this.prisma.permission.findUnique({
      where: {
        resource_action: {
          resource,
          action,
        },
      },
    });
  }

  /**
   * Check if permission exists
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.permission.count({
      where: { id },
    });

    return count > 0;
  }

  /**
   * Create permission
   */
  async create(
    data: Prisma.PermissionCreateInput,
  ) {
    return this.prisma.permission.create({
      data,
    });
  }

  /**
   * Update permission
   */
  async update(
    id: string,
    data: Prisma.PermissionUpdateInput,
  ) {
    return this.prisma.permission.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete permission
   */
  async delete(id: string) {
    return this.prisma.permission.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Restore permission
   */
  async restore(id: string) {
    return this.prisma.permission.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * Find permission with assigned roles
   */
  async findWithRoles(id: string) {
    return this.prisma.permission.findUnique({
      where: { id },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    });
  }
}