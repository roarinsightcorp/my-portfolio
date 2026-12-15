import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import {
  LoginMethod,
  LoginResult,
  SessionStatus,
  UserStatus,
} from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface';
import { LoginResult as AuthLoginResult } from '../interfaces/login-result.interface';
import { RegisterResult } from '../interfaces/register-result.interface';
import { LoginHistoryRepository } from '../repositories/login-history.repository';
import { RoleRepository } from '../repositories/role.repository';
import { SessionRepository } from '../repositories/session.repository';
import { UserRepository } from '../repositories/user.repository';
import { EmailService } from '../services/email.service';
import { PasswordService } from '../services/password.service';
import { SessionsService } from '../services/sessions.service';
import { TokenService } from '../services/token.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';

const MAX_FAILED_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly userRepository: UserRepository,
    private readonly roleRepository: RoleRepository,
    private readonly sessionRepository: SessionRepository,
    private readonly loginHistoryRepository: LoginHistoryRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService,
    private readonly sessionsService: SessionsService,
    private readonly emailService: EmailService,
  ) {}

  async register(dto: RegisterDto): Promise<RegisterResult> {
    this.emailService.assertConfigured();

    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();

    const [existingEmail, existingUsername] = await Promise.all([
      this.userRepository.findByEmail(email),
      this.userRepository.findByUsername(username),
    ]);
    if (existingEmail) {
      throw new ConflictException('Email is already registered.');
    }
    if (existingUsername) {
      throw new ConflictException('Username is already taken.');
    }
    if (dto.phone) {
      const existingPhone = await this.userRepository.findByPhone(dto.phone);
      if (existingPhone) {
        throw new ConflictException('Phone number is already registered.');
      }
    }

    const passwordHash = await this.passwordService.hashPassword(dto.password);
    const verificationToken = this.passwordService.generateVerificationToken();
    const defaultRole = await this.roleRepository.findDefaultRole();
    await this.emailService.sendVerificationEmail(email, verificationToken);

    const user = await this.prisma.$transaction(async (tx) => {
      return tx.user.create({
        data: {
          email,
          username,
          phone: dto.phone,
          passwordHash,
          status: UserStatus.ACTIVE,
          emailVerified: false,
          emailVerificationToken: verificationToken,
          emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
          profile: {
            create: {
              firstName: dto.firstName.trim(),
              lastName: dto.lastName.trim(),
            },
          },
          ...(defaultRole
            ? {
                roles: {
                  create: {
                    roleId: defaultRole.id,
                    assignedBy: 'SYSTEM_REGISTER',
                  },
                },
              }
            : {}),
        },
      });
    });

    const roles = defaultRole ? [defaultRole.name] : [];

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        status: user.status,
        roles,
      },
      requiresEmailVerification: true,
    };
  }

  async login(
    dto: LoginDto,
    meta?: { ipAddress?: string; userAgent?: string },
  ): Promise<AuthLoginResult> {
    const identifier = dto.identifier.trim();
    const user = identifier.includes('@')
      ? await this.userRepository.findByEmail(identifier.toLowerCase())
      : await this.userRepository.findByUsername(identifier);

    if (!user || user.deletedAt) {
      await this.loginHistoryRepository.create({
        email: identifier.includes('@') ? identifier.toLowerCase() : undefined,
        username: !identifier.includes('@') ? identifier : undefined,
        method: LoginMethod.PASSWORD,
        result: LoginResult.FAILED,
        failureReason: 'Invalid credentials',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      await this.loginHistoryRepository.create({
        user: { connect: { id: user.id } },
        email: user.email,
        username: user.username,
        method: LoginMethod.PASSWORD,
        result: LoginResult.LOCKED,
        failureReason: 'Account temporarily locked',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new ForbiddenException(
        'Account is temporarily locked due to failed login attempts.',
      );
    }

    if (user.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException(`Account is ${user.status.toLowerCase()}.`);
    }

    if (!user.emailVerified) {
      throw new ForbiddenException(
        'Verify your email address before signing in.',
      );
    }

    const validPassword = await this.passwordService.verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!validPassword) {
      const updated = await this.userRepository.incrementFailedLoginAttempts(
        user.id,
      );
      if (updated.failedLoginAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
        await this.userRepository.lockAccount(
          user.id,
          new Date(Date.now() + LOCK_DURATION_MS),
        );
      }
      await this.loginHistoryRepository.create({
        user: { connect: { id: user.id } },
        email: user.email,
        username: user.username,
        method: LoginMethod.PASSWORD,
        result: LoginResult.FAILED,
        failureReason: 'Incorrect password',
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
      throw new UnauthorizedException('Invalid credentials.');
    }

    await this.userRepository.unlockAccount(user.id);
    await this.userRepository.updateLastLogin(user.id);

    const userWithRoles = await this.userRepository.findWithRoles(user.id);
    const roles =
      userWithRoles?.roles
        .filter((ur) => !ur.deletedAt && !ur.role.deletedAt)
        .map((ur) => ur.role.name) ?? [];

    const sessionId = randomUUID();
    const issued = await this.tokenService.generateTokenPair({
      userId: user.id,
      email: user.email,
      username: user.username,
      status: user.status,
      roles,
      sessionId,
    });

    const refreshTokenHash = await this.passwordService.hashRefreshToken(
      issued.tokens.refreshToken,
    );

    await this.sessionsService.createSession({
      id: sessionId,
      userId: user.id,
      refreshTokenHash,
      accessTokenId: issued.accessTokenId,
      refreshTokenId: issued.refreshTokenId,
      expiresAt: this.tokenService.getSessionExpiry(roles, new Date()),
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    await this.loginHistoryRepository.create({
      user: { connect: { id: user.id } },
      sessionId,
      email: user.email,
      username: user.username,
      method: LoginMethod.PASSWORD,
      result: LoginResult.SUCCESS,
      ipAddress: meta?.ipAddress,
      userAgent: meta?.userAgent,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        status: user.status,
        roles,
        sessionId,
        jwtId: issued.accessTokenId,
      },
      tokens: issued.tokens,
      sessionId,
      expiresIn: Math.floor(
        (issued.refreshExpiresAt.getTime() - Date.now()) / 1000,
      ),
    };
  }

  async refreshTokens(userId: string, sessionId: string, refreshToken: string) {
    const session = await this.sessionRepository.findById(sessionId);
    if (
      !session ||
      session.userId !== userId ||
      session.deletedAt ||
      session.status !== SessionStatus.ACTIVE ||
      session.revokedAt ||
      session.expiresAt < new Date()
    ) {
      throw new UnauthorizedException('Invalid or expired session.');
    }

    const matches = await this.passwordService.verifyRefreshToken(
      refreshToken,
      session.refreshTokenHash,
    );
    if (!matches) {
      await this.sessionsService.revokeSession(sessionId);
      throw new UnauthorizedException('Refresh token mismatch.');
    }

    const userWithRoles = await this.userRepository.findWithRoles(userId);
    if (
      !userWithRoles ||
      userWithRoles.deletedAt ||
      userWithRoles.status !== UserStatus.ACTIVE
    ) {
      throw new UnauthorizedException('User account is inactive.');
    }

    const roles = userWithRoles.roles
      .filter((ur) => !ur.deletedAt && !ur.role.deletedAt)
      .map((ur) => ur.role.name);

    const sessionExpiresAt = this.tokenService.getSessionExpiry(
      roles,
      session.createdAt,
    );
    if (sessionExpiresAt <= new Date()) {
      await this.sessionsService.revokeSession(sessionId);
      throw new UnauthorizedException('Session reached its maximum lifetime. Sign in again.');
    }

    const issued = await this.tokenService.generateTokenPair({
      userId: userWithRoles.id,
      email: userWithRoles.email,
      username: userWithRoles.username,
      status: userWithRoles.status,
      roles,
      sessionId,
    });

    const newRefreshHash = await this.passwordService.hashRefreshToken(
      issued.tokens.refreshToken,
    );

    await this.sessionsService.rotateSessionTokens(sessionId, {
      refreshTokenHash: newRefreshHash,
      accessTokenId: issued.accessTokenId,
      refreshTokenId: issued.refreshTokenId,
      expiresAt: sessionExpiresAt,
    });

    return issued.tokens;
  }

  async logout(user: AuthenticatedUser) {
    if (user.sessionId) {
      await this.sessionsService.revokeSession(user.sessionId, user.id);
    }
    return { message: 'Logged out successfully.' };
  }

  async logoutAll(userId: string) {
    await this.sessionsService.revokeAllUserSessions(userId);
    return { message: 'All active sessions revoked.' };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    this.emailService.assertConfigured();

    const user = await this.userRepository.findByEmail(
      dto.email.trim().toLowerCase(),
    );
    if (user && !user.deletedAt) {
      const token = this.passwordService.generateResetToken();
      await this.userRepository.update(user.id, {
        passwordResetToken: token,
        passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000),
      });
      await this.emailService.sendPasswordResetEmail(user.email, token);
    }
    return {
      message:
        'If an account exists for that email, a password reset link has been sent.',
    };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        passwordResetToken: dto.token,
        passwordResetExpires: { gt: new Date() },
        deletedAt: null,
      },
    });
    if (!user) {
      throw new BadRequestException('Invalid or expired password reset token.');
    }

    const passwordHash = await this.passwordService.hashPassword(
      dto.newPassword,
    );
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
        passwordResetToken: null,
        passwordResetExpires: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
    await this.sessionsService.revokeAllUserSessions(user.id);
    return { message: 'Password reset successfully.' };
  }

  async verifyEmail(dto: VerifyEmailDto) {
    const user = await this.prisma.user.findFirst({
      where: {
        emailVerificationToken: dto.token,
        emailVerificationExpires: { gt: new Date() },
        deletedAt: null,
      },
    });
    if (!user) {
      throw new BadRequestException('Invalid or expired verification token.');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    return { message: 'Email verified successfully.' };
  }
}
