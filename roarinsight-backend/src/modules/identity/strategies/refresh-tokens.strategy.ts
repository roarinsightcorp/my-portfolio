import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Request } from 'express';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { REFRESH_STRATEGY } from '../constants/jwt.constants';
import { RefreshTokenPayload } from '../interfaces/refresh-token-payload.interface';

export interface RefreshTokenUser extends RefreshTokenPayload {
  refreshToken: string;
}

function extractRefreshToken(req: Request): string | null {
  const authHeader = req.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const bodyToken = (req.body as { refreshToken?: unknown } | undefined)?.refreshToken;
  return typeof bodyToken === 'string' && bodyToken.length > 0 ? bodyToken : null;
}

@Injectable()
export class RefreshTokensStrategy extends PassportStrategy(Strategy, REFRESH_STRATEGY) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([extractRefreshToken]),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('jwt.refreshSecret'),
      passReqToCallback: true,
    });
  }

  validate(req: Request, payload: RefreshTokenPayload): RefreshTokenUser {
    const refreshToken = extractRefreshToken(req);
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is missing.');
    }
    return {
      ...payload,
      refreshToken,
    };
  }
}
