// src/modules/identity/interfaces/jwt-payload.interface.ts

import { UserStatus } from '../../../../generated/prisma/client';
import { JwtClaims } from './jwt-claims.interface';

export interface JwtPayload extends JwtClaims {
  /**
   * Subject (User ID)
   */
  sub: string;

  /**
   * User email
   */
  email: string;

  /**
   * Username
   */
  username: string;

  /**
   * Current account status
   */
  status: UserStatus;

  /**
   * User roles
   */
  roles: string[];

  /**
   * Session ID
   */
  sid: string;

  /**
   * JWT ID
   */
  jti: string;
}