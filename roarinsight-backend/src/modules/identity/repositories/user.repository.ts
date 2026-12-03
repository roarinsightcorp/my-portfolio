// src/modules/repositories/user.repository.ts

import { Injectable } from '@nestjs/common';
import { Prisma, UserStatus } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Find user by ID
   */
  async findById(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
    });
  }

  /**
   * Find user by email
   */
  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Find user by username
   */
  async findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
    });
  }

  /**
   * Find user by phone number
   */
  async findByPhone(phone: string) {
    return this.prisma.user.findUnique({
      where: { phone },
    });
  }

  /**
   * Check if a user exists
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.user.count({
      where: { id },
    });

    return count > 0;
  }

  /**
   * Create user
   */
  async create(data: Prisma.UserCreateInput) {
    return this.prisma.user.create({
      data,
    });
  }

  /**
   * Update user
   */
  async update(id: string, data: Prisma.UserUpdateInput) {
    return this.prisma.user.update({
      where: { id },
      data,
    });
  }

  /**
   * Soft delete user
   */
  async softDelete(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Restore soft deleted user
   */
  async restore(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * Change password
   */
  async changePassword(
  id: string,
  passwordHash: string,
) {
  return this.prisma.user.update({
    where: { id },
    data: {
      passwordHash,
      passwordChangedAt: new Date(),
    },
  });
}

  /**
   * Change account status
   */
  async changeStatus(
    id: string,
    status: UserStatus,
  ) {
    return this.prisma.user.update({
      where: { id },
      data: {
        status,
      },
    });
  }

  /**
   * Verify email
   */
  async verifyEmail(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: {
        emailVerified: true,
      },
    });
  }

  /**
   * Verify phone
   */
  async verifyPhone(id: string) {
    return this.prisma.user.update({
      where: { id },
      data: {
        phoneVerified: true,
      },
    });
  }

  /**
     * Load user with roles
     */
    async findWithRoles(id: string) {
    return this.prisma.user.findUnique({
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

  /**
   * Load user with profile
   */
  async findWithProfile(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
      },
    });
  }

  async updateLastLogin(id: string) {
    return this.prisma.user.update({
        where: { id },
        data: {
        lastLogin: new Date(),
        },
    });
    }
  
    /**
     * Find multiple users
     */
  async findMany(args?: Prisma.UserFindManyArgs) {
    return this.prisma.user.findMany(args);
    }

    /**
     * Find all users
     */
  async findAll() {
    return this.prisma.user.findMany();
    }

    /**
     * Find users with pagination
     */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.UserWhereInput,
    orderBy?: Prisma.UserOrderByWithRelationInput,
    ) {
    const skip = (page - 1) * limit;

    const [data, total] = await this.prisma.$transaction([
        this.prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        }),
        this.prisma.user.count({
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
     * Find users by IDs
     */
  async findByIds(ids: string[]) {
    return this.prisma.user.findMany({
        where: {
        id: {
            in: ids,
        },
        },
    });
    }

    /**
     * Find active users
     */
  async findActiveUsers() {
    return this.prisma.user.findMany({
        where: {
        status: UserStatus.ACTIVE,
        deletedAt: null,
        },
    });
    }

    /**
     * Find soft deleted users
     */
  async findDeletedUsers() {
    return this.prisma.user.findMany({
        where: {
        deletedAt: {
            not: null,
        },
        },
    });
    }

    /**
     * Increment failed login attempts
     */
  async incrementFailedLoginAttempts(id: string) {
    return this.prisma.user.update({
        where: { id },
        data: {
        failedLoginAttempts: {
            increment: 1,
        },
        },
    });
    }

    /**
     * Reset failed login attempts
     */
  async resetFailedLoginAttempts(id: string) {
    return this.prisma.user.update({
        where: { id },
        data: {
        failedLoginAttempts: 0,
        },
    });
    }

    /**
     * Lock account
     */
  async lockAccount(
    id: string,
    lockedUntil: Date,
    ) {
    return this.prisma.user.update({
        where: { id },
        data: {
        lockedUntil,
        },
    });
    }

    /**
     * Unlock account
     */
  async unlockAccount(id: string) {
    return this.prisma.user.update({
        where: { id },
        data: {
        lockedUntil: null,
        failedLoginAttempts: 0,
        },
    });
    }

  /**
   * Load user with active sessions
   */
  async findWithSessions(id: string) {
    return this.prisma.user.findUnique({
      where: { id },
      include: {
        sessions: true,
      },
    });
  }
}

