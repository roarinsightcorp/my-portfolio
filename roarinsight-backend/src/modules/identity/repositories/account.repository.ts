// src/modules/repositories/account.repository.ts

import { Injectable } from '@nestjs/common';
import {
  AuthProvider,
  Prisma,
} from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class AccountRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Find account by ID
   */
  async findById(id: string) {
    return this.prisma.account.findUnique({
      where: { id },
    });
  }

  /**
   * Find OAuth accounts by provider
   */
  async findByProvider(
    provider: AuthProvider,
  ) {
    return this.prisma.account.findMany({
      where: {
        provider,
        deletedAt: null,
      },
    });
  }

  /**
   * Find provider account
   */
  async findByProviderAccountId(
    provider: AuthProvider,
    providerAccountId: string,
  ) {
    return this.prisma.account.findUnique({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId,
        },
      },
    });
  }

  /**
   * Find all linked accounts for a user
   */
  async findUserAccounts(userId: string) {
    return this.prisma.account.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * Link OAuth account
   */
  async linkAccount(
    data: Prisma.AccountCreateInput,
  ) {
    return this.prisma.account.create({
      data,
    });
  }

  /**
   * Update OAuth account
   */
  async update(
    id: string,
    data: Prisma.AccountUpdateInput,
  ) {
    return this.prisma.account.update({
      where: { id },
      data,
    });
  }

  /**
   * Unlink OAuth account (soft delete)
   */
  async unlinkAccount(id: string) {
    return this.prisma.account.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Restore OAuth account
   */
  async restore(id: string) {
    return this.prisma.account.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });
  }

  /**
   * Check existence
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.account.count({
      where: { id },
    });

    return count > 0;
  }

  /**
   * Find many
   */
  async findMany(
    args?: Prisma.AccountFindManyArgs,
  ) {
    return this.prisma.account.findMany(args);
  }

  /**
   * Paginated accounts
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.AccountWhereInput,
    orderBy?: Prisma.AccountOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] =
      await this.prisma.$transaction([
        this.prisma.account.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            user: true,
          },
        }),
        this.prisma.account.count({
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