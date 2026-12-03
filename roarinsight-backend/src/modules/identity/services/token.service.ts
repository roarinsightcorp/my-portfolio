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

    const accessExpiresIn =
      this.configService.get<string>('jwt.expiresIn') ?? '15m';
    const refreshExpiresIn =
      this.configService.get<string>('jwt.refreshExpiresIn') ?? '7d';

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
