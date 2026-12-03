import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { SessionStatus, UserStatus } from '../../../../generated/prisma/client';
import { JWT_STRATEGY } from '../constants/jwt.constants';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { JwtPayload } from '../interfaces/jwt.payload.interface';
import { SessionRepository } from '../repositories/session.repository';
import { UserRepository } from '../repositories/user.repository';

@Injectable()
export class AccessTokenStrategy extends PassportStrategy(Strategy, JWT_STRATEGY) {
  constructor(
    configService: ConfigService,
    private readonly userRepository: UserRepository,
    private readonly sessionRepository: SessionRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.getOrThrow<string>('jwt.secret'),
    });
  }

  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.userRepository.findWithRoles(payload.sub);
    if (!user || user.deletedAt || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is inactive or unavailable.');
    }

    if (payload.sid) {
      const session = await this.sessionRepository.findById(payload.sid);
      if (
        !session ||
        session.deletedAt ||
        session.status !== SessionStatus.ACTIVE ||
        session.revokedAt ||
        session.expiresAt < new Date()
      ) {
        throw new UnauthorizedException('Session has expired or been revoked.');
      }
    }

    const roles = user.roles
      .filter((ur) => !ur.deletedAt && !ur.role.deletedAt)
      .map((ur) => ur.role.name);

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      status: user.status,
      roles,
      sessionId: payload.sid,
      jwtId: payload.jti,
    };
  }
}
