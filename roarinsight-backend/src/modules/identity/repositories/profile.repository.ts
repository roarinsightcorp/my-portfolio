// src/modules/repositories/profile.repository.ts

import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find profile by ID
   */
  async findById(id: string) {
    return this.prisma.profile.findUnique({
      where: { id },
    });
  }

  /**
   * Find profile by user ID
   */
  async findByUserId(userId: string) {
    return this.prisma.profile.findUnique({
      where: { userId },
    });
  }

  /**
   * Check if profile exists
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.profile.count({
      where: { id },
    });

    return count > 0;
  }

  /**
   * Create profile
   */
  async create(data: Prisma.ProfileCreateInput) {
    return this.prisma.profile.create({
      data,
    });
  }

  /**
   * Update profile
   */
  async update(
    userId: string,
    data: Prisma.ProfileUpdateInput,
  ) {
    return this.prisma.profile.update({
      where: { userId },
      data,
    });
  }

  /**
   * Soft delete profile
   */
  async delete(userId: string) {
    return this.prisma.profile.update({
      where: { userId },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Restore profile
   */
  async restore(userId: string) {
    return this.prisma.profile.update({
      where: { userId },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * Find profile with associated user
   */
  async findWithUser(userId: string) {
    return this.prisma.profile.findUnique({
      where: { userId },
      include: {
        user: true,
      },
    });
  }

  /**
   * Find many profiles
   */
  async findMany(args?: Prisma.ProfileFindManyArgs) {
    return this.prisma.profile.findMany(args);
  }

  /**
   * Paginated profiles
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.ProfileWhereInput,
    orderBy?: Prisma.ProfileOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.profile.findMany({
        where,
        orderBy,
        skip,
        take: limit,
      }),
      this.prisma.profile.count({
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
}