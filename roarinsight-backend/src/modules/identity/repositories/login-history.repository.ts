// src/modules/repositories/login-history.repository.ts

import { Injectable } from '@nestjs/common';
import {
  LoginResult,
  Prisma,
} from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class LoginHistoryRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Create login history
   */
  async create(
    data: Prisma.LoginHistoryCreateInput,
  ) {
    return this.prisma.loginHistory.create({
      data,
    });
  }

  /**
   * Find login history by user
   */
  async findByUser(userId: string) {
    return this.prisma.loginHistory.findMany({
      where: {
        userId,
      },
      orderBy: {
        loggedInAt: 'desc',
      },
    });
  }

  /**
   * Latest login
   */
  async findLatest(
    userId: string,
  ) {
    return this.prisma.loginHistory.findFirst({
      where: {
        userId,
      },
      orderBy: {
        loggedInAt: 'desc',
      },
    });
  }

  /**
   * Failed login attempts
   */
  async findFailedAttempts(
    email: string,
  ) {
    return this.prisma.loginHistory.findMany({
      where: {
        email,
        result: LoginResult.FAILED,
      },
      orderBy: {
        loggedInAt: 'desc',
      },
    });
  }

  /**
   * Count failed attempts
   */
  async countFailedAttempts(
    email: string,
  ): Promise<number> {
    return this.prisma.loginHistory.count({
      where: {
        email,
        result: LoginResult.FAILED,
      },
    });
  }

  /**
   * Find many
   */
  async findMany(
    args?: Prisma.LoginHistoryFindManyArgs,
  ) {
    return this.prisma.loginHistory.findMany(args);
  }

  /**
   * Paginated history
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.LoginHistoryWhereInput,
    orderBy?: Prisma.LoginHistoryOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] =
      await this.prisma.$transaction([
        this.prisma.loginHistory.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            user: true,
          },
        }),
        this.prisma.loginHistory.count({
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
   * Delete old audit records
   */
  async deleteOlderThan(
    date: Date,
  ) {
    return this.prisma.loginHistory.deleteMany({
      where: {
        loggedInAt: {
          lt: date,
        },
      },
    });
  }
}