import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserStatus } from '../../../../generated/prisma/client';
import { ProfileRepository } from '../repositories/profile.repository';
import { UserRepository } from '../repositories/user.repository';
import { PasswordService } from './password.service';
import { RolesService } from './roles.service';
import { SessionsService } from './sessions.service';

@Injectable()
export class UserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly profileRepository: ProfileRepository,
    private readonly passwordService: PasswordService,
    private readonly rolesService: RolesService,
    private readonly sessionsService: SessionsService,
  ) {}

  async getMe(userId: string) {
    const user = await this.userRepository.findWithRoles(userId);
    if (!user || user.deletedAt) {
      throw new NotFoundException('User not found.');
    }
    const profile = await this.profileRepository.findByUserId(userId);

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      phone: user.phone,
      status: user.status,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      lastLogin: user.lastLogin,
      roles: user.roles
        .filter((ur) => !ur.deletedAt && !ur.role.deletedAt)
        .map((ur) => ur.role.name),
      profile,
      createdAt: user.createdAt,
    };
  }

  async updateProfile(
    userId: string,
    dto: {
      firstName?: string;
      lastName?: string;
      bio?: string;
      website?: string;
      timezone?: string;
      country?: string;
      city?: string;
    },
  ) {
    const existing = await this.profileRepository.findByUserId(userId);
    if (!existing) {
      return this.profileRepository.create({
        user: { connect: { id: userId } },
        firstName: dto.firstName ?? 'RoarInsight',
        lastName: dto.lastName ?? 'User',
        bio: dto.bio,
        website: dto.website,
        timezone: dto.timezone,
        country: dto.country,
        city: dto.city,
      });
    }
    return this.profileRepository.update(userId, dto);
  }

  async updateAvatar(userId: string, avatar: string) {
    const existing = await this.profileRepository.findByUserId(userId);
    if (!existing) {
      throw new NotFoundException('Profile not found.');
    }
    return this.profileRepository.update(userId, { avatar });
  }

  async updatePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    const valid = await this.passwordService.verifyPassword(
      currentPassword,
      user.passwordHash,
    );
    if (!valid) {
      throw new BadRequestException('Current password is incorrect.');
    }
    const hash = await this.passwordService.hashPassword(newPassword);
    await this.userRepository.changePassword(userId, hash);
    await this.sessionsService.revokeAllUserSessions(userId);
    return { message: 'Password updated successfully.' };
  }

  async listUsers(page = 1, limit = 20, search?: string) {
    const where = {
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' as const } },
              { username: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const result = await this.userRepository.findPaginated(page, limit, where, {
      createdAt: 'desc',
    });

    return {
      data: result.data.map(({ passwordHash: _pw, ...safe }) => safe),
      meta: result.meta,
    };
  }

  async changeUserStatus(userId: string, status: UserStatus) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    const updated = await this.userRepository.changeStatus(userId, status);
    const { passwordHash: _pw, ...safe } = updated;
    return safe;
  }

  async assignRoles(userId: string, roleIds: string[], assignedBy: string) {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return this.rolesService.assignRolesToUser(userId, roleIds, assignedBy);
  }
}
