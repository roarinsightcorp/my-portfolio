// src/modules/identity/interfaces/authenticated-user.interface.ts

import { UserStatus } from '../../../../generated/prisma/client';

export interface AuthenticatedUser {
  id: string;

  email: string;

  username: string;

  status: UserStatus;

  roles: string[];

  sessionId: string;

  jwtId: string;
}