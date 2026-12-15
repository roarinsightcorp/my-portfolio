import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import { UserStatus } from '../../../../generated/prisma/client';
import { JwtPayload } from '../interfaces/jwt.payload.interface';
import { RefreshTokenPayload } from '../interfaces/refresh-token-payload.interface';
import { TokenPair } from '../interfaces/token-pair.interface';

export interface IssueTokensInput {
  userId: string;
  email: string;
  username: string;
  status: UserStatus;
  roles: string[];
  sessionId: string;
}

export interface SessionSecurityPolicy {
  accessTokenTtl: string;
  idleTimeoutMs: number;
  absoluteLifetimeMs: number;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const SESSION_POLICIES: Record<string, SessionSecurityPolicy> = {
  SUPER_ADMIN: { accessTokenTtl: '5m', idleTimeoutMs: 15 * MINUTE, absoluteLifetimeMs: 4 * HOUR },
  ADMIN: { accessTokenTtl: '5m', idleTimeoutMs: 30 * MINUTE, absoluteLifetimeMs: 8 * HOUR },
  MANAGER: { accessTokenTtl: '10m', idleTimeoutMs: HOUR, absoluteLifetimeMs: 12 * HOUR },
  SUPPORT: { accessTokenTtl: '15m', idleTimeoutMs: 4 * HOUR, absoluteLifetimeMs: DAY },
  MODERATOR: { accessTokenTtl: '15m', idleTimeoutMs: 4 * HOUR, absoluteLifetimeMs: DAY },
  INSTRUCTOR: { accessTokenTtl: '15m', idleTimeoutMs: 4 * HOUR, absoluteLifetimeMs: DAY },
  AUTHOR: { accessTokenTtl: '15m', idleTimeoutMs: 4 * HOUR, absoluteLifetimeMs: DAY },
  CUSTOMER: { accessTokenTtl: '15m', idleTimeoutMs: 7 * DAY, absoluteLifetimeMs: 30 * DAY },
  STUDENT: { accessTokenTtl: '15m', idleTimeoutMs: 7 * DAY, absoluteLifetimeMs: 30 * DAY },
  USER: { accessTokenTtl: '15m', idleTimeoutMs: 7 * DAY, absoluteLifetimeMs: 30 * DAY },
};

// Unknown or newly introduced roles get a short, management-grade baseline
// until an explicit sensitivity policy is assigned.
const DEFAULT_SESSION_POLICY = SESSION_POLICIES.MANAGER;

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async generateTokenPair(input: IssueTokensInput): Promise<{
    tokens: TokenPair;
    accessTokenId: string;
    refreshTokenId: string;
    refreshExpiresAt: Date;
  }> {
    const accessTokenId = randomUUID();
    const refreshTokenId = randomUUID();

    const policy = this.getSessionPolicy(input.roles);
    const accessExpiresIn = policy.accessTokenTtl;
    const refreshExpiresIn = `${Math.floor(policy.idleTimeoutMs / MINUTE)}m`;

    const accessPayload: JwtPayload = {
      sub: input.userId,
      email: input.email,
      username: input.username,
      status: input.status,
      roles: input.roles,
      sid: input.sessionId,
      jti: accessTokenId,
    };

    const refreshPayload: RefreshTokenPayload = {
      sub: input.userId,
      sid: input.sessionId,
      jti: refreshTokenId,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload, {
        secret: this.configService.getOrThrow<string>('jwt.secret'),
        expiresIn: accessExpiresIn as JwtSignOptions['expiresIn'],
      }),
      this.jwtService.signAsync(refreshPayload, {
        secret: this.configService.getOrThrow<string>('jwt.refreshSecret'),
        expiresIn: refreshExpiresIn as JwtSignOptions['expiresIn'],
      }),
    ]);

    return {
      tokens: { accessToken, refreshToken },
      accessTokenId,
      refreshTokenId,
      refreshExpiresAt: this.computeExpiryDate(refreshExpiresIn),
    };
  }

  getSessionPolicy(roles: string[]): SessionSecurityPolicy {
    // If a user has several roles, enforce the strictest applicable policy.
    const policies = roles
      .map((role) => SESSION_POLICIES[role])
      .filter((policy): policy is SessionSecurityPolicy => Boolean(policy));
    return policies.reduce(
      (strictest, policy) => policy.absoluteLifetimeMs < strictest.absoluteLifetimeMs ? policy : strictest,
      DEFAULT_SESSION_POLICY,
    );
  }

  getSessionExpiry(roles: string[], createdAt: Date, now = new Date()): Date {
    const policy = this.getSessionPolicy(roles);
    const idleExpiry = now.getTime() + policy.idleTimeoutMs;
    const absoluteExpiry = createdAt.getTime() + policy.absoluteLifetimeMs;
    return new Date(Math.min(idleExpiry, absoluteExpiry));
  }

  private computeExpiryDate(duration: string): Date {
    const match = /^(\d+)([smhd])$/i.exec(duration.trim());
    const now = Date.now();
    if (!match) {
      return new Date(now + 7 * 24 * 60 * 60 * 1000);
    }
    const value = Number(match[1]);
    const unit = match[2].toLowerCase();
    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };
    return new Date(now + value * (multipliers[unit] ?? 86400000));
  }
}
