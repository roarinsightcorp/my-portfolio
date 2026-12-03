// interfaces/session/current-session.interface.ts

import { SessionStatus } from '../../../../generated/prisma/client';

export interface CurrentSession {
  id: string;

  userId: string;

  status: SessionStatus;

  ipAddress?: string | null;

  userAgent?: string | null;

  browser?: string | null;

  operatingSystem?: string | null;

  device?: string | null;

  location?: string | null;

  lastActivity?: Date | null;

  expiresAt: Date;

  createdAt: Date;
}

