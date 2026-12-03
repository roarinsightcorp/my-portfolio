import { Injectable, NotFoundException } from '@nestjs/common';
import { SessionStatus } from '../../../../generated/prisma/client';
import { SessionRepository } from '../repositories/session.repository';

@Injectable()
export class SessionsService {
  constructor(private readonly sessionRepository: SessionRepository) {}

  async createSession(input: {
    id?: string;
    userId: string;
    refreshTokenHash: string;
    accessTokenId: string;
    refreshTokenId: string;
    expiresAt: Date;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.sessionRepository.create({
      ...(input.id ? { id: input.id } : {}),
      user: { connect: { id: input.userId } },
      refreshTokenHash: input.refreshTokenHash,
      accessTokenId: input.accessTokenId,
      refreshTokenId: input.refreshTokenId,
      expiresAt: input.expiresAt,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
      status: SessionStatus.ACTIVE,
      lastActivity: new Date(),
    });
  }

  async findById(id: string) {
    return this.sessionRepository.findById(id);
  }

  async findActiveByUser(userId: string) {
    return this.sessionRepository.findActiveByUser(userId);
  }

  async rotateSessionTokens(
    sessionId: string,
    data: {
      refreshTokenHash: string;
      accessTokenId: string;
      refreshTokenId: string;
      expiresAt: Date;
    },
  ) {
    return this.sessionRepository['prisma'].session.update({
      where: { id: sessionId },
      data: {
        refreshTokenHash: data.refreshTokenHash,
        accessTokenId: data.accessTokenId,
        refreshTokenId: data.refreshTokenId,
        expiresAt: data.expiresAt,
        lastActivity: new Date(),
      },
    });
  }

  async revokeSession(sessionId: string, userId?: string) {
    const session = await this.sessionRepository.findById(sessionId);
    if (!session || (userId && session.userId !== userId)) {
      throw new NotFoundException('Session not found.');
    }
    return this.sessionRepository.revoke(sessionId);
  }

  async revokeAllUserSessions(userId: string) {
    return this.sessionRepository.revokeAll(userId);
  }
}
