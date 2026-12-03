// src/modules/repositories/session.repository.ts

import { Injectable } from '@nestjs/common';
import {
  Prisma,
  SessionStatus,
} from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

@Injectable()
export class SessionRepository {
  constructor(
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Create session
   */
  async create(
    data: Prisma.SessionCreateInput,
  ) {
    return this.prisma.session.create({
      data,
    });
  }

  /**
   * Find session by ID
   */
  async findById(id: string) {
    return this.prisma.session.findUnique({
      where: { id },
    });
  }

  /**
   * Find session by refresh token hash
   */
  async findByRefreshTokenHash(
    refreshTokenHash: string,
  ) {
    return this.prisma.session.findFirst({
      where: {
        refreshTokenHash,
        deletedAt: null,
      },
    });
  }

  /**
   * Find all sessions for a user
   */
  async findByUser(userId: string) {
    return this.prisma.session.findMany({
      where: {
        userId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Find active sessions for a user
   */
  async findActiveByUser(userId: string) {
    return this.prisma.session.findMany({
      where: {
        userId,
        status: SessionStatus.ACTIVE,
        revokedAt: null,
        deletedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      orderBy: {
        lastActivity: 'desc',
      },
    });
  }

  /**
   * Find expired sessions
   */
  async findExpired() {
    return this.prisma.session.findMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
        deletedAt: null,
      },
    });
  }

  /**
   * Find revoked sessions
   */
  async findRevoked() {
    return this.prisma.session.findMany({
      where: {
        revokedAt: {
          not: null,
        },
      },
    });
  }

  /**
   * Check if session exists
   */
  async exists(id: string): Promise<boolean> {
    const count = await this.prisma.session.count({
      where: { id },
    });

    return count > 0;
  }

  /**
   * Find many sessions
   */
  async findMany(
    args?: Prisma.SessionFindManyArgs,
  ) {
    return this.prisma.session.findMany(args);
  }

  /**
   * Paginated sessions
   */
  async findPaginated(
    page = 1,
    limit = 20,
    where?: Prisma.SessionWhereInput,
    orderBy?: Prisma.SessionOrderByWithRelationInput,
  ) {
    const skip = (page - 1) * limit;

    const [data, total] =
      await this.prisma.$transaction([
        this.prisma.session.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: {
            user: true,
          },
        }),
        this.prisma.session.count({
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
   * Update last activity
   */
  async updateActivity(id: string) {
    return this.prisma.session.update({
      where: { id },
      data: {
        lastActivity: new Date(),
      },
    });
  }

  /**
   * Revoke session
   */
  async revoke(id: string) {
    return this.prisma.session.update({
      where: { id },
      data: {
        status: SessionStatus.REVOKED,
        revokedAt: new Date(),
      },
    });
  }

  /**
   * Revoke all user sessions
   */
  async revokeAll(userId: string) {
    return this.prisma.session.updateMany({
      where: {
        userId,
        status: SessionStatus.ACTIVE,
      },
      data: {
        status: SessionStatus.REVOKED,
        revokedAt: new Date(),
      },
    });
  }

  /**
   * Delete expired sessions (soft delete)
   */
  async deleteExpired() {
    return this.prisma.session.updateMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
        deletedAt: null,
      },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Soft delete session
   */
  async softDelete(id: string) {
    return this.prisma.session.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });
  }

  /**
   * Restore session
   */
  async restore(id: string) {
    return this.prisma.session.update({
      where: { id },
      data: {
        deletedAt: null,
      },
    });
  }
}