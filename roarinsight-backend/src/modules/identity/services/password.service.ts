import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { randomBytes, randomInt } from 'crypto';

@Injectable()
export class PasswordService {
  private readonly saltRounds: number;

  constructor(
    private readonly configService: ConfigService,
  ) {
    this.saltRounds = Number(
      this.configService.get<string>('BCRYPT_ROUNDS', '12'),
    );
  }

  /**
   * Hash a user password.
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, this.saltRounds);
  }

  /**
   * Verify a password against its hash.
   */
  async verifyPassword(
    password: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  /**
   * Hash a refresh token before storing it.
   */
  async hashRefreshToken(
    refreshToken: string,
  ): Promise<string> {
    return bcrypt.hash(refreshToken, this.saltRounds);
  }

  /**
   * Verify refresh token.
   */
  async verifyRefreshToken(
    refreshToken: string,
    hash: string,
  ): Promise<boolean> {
    return bcrypt.compare(refreshToken, hash);
  }

  /**
   * Generate email verification token.
   */
  generateVerificationToken(
    bytes = 32,
  ): string {
    return randomBytes(bytes).toString('hex');
  }

  /**
   * Generate password reset token.
   */
  generateResetToken(
    bytes = 32,
  ): string {
    return randomBytes(bytes).toString('hex');
  }

  /**
   * Generate numeric OTP.
   */
  generateOtp(
    length = 6,
  ): string {
    let otp = '';

    for (let i = 0; i < length; i++) {
      otp += randomInt(0, 10);
    }

    return otp;
  }

  /**
   * Generate secure random password.
   */
  generateRandomPassword(
    length = 20,
  ): string {
    return randomBytes(length)
      .toString('base64')
      .replace(/[+/=]/g, '')
      .slice(0, length);
  }
}