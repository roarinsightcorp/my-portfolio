// interfaces/oauth/oauth-profile.interface.ts

import { AuthProvider } from '../../../../generated/prisma/client';

export interface OAuthProfile {
  provider: AuthProvider;

  providerAccountId: string;

  email: string;

  displayName?: string;

  firstName?: string;

  lastName?: string;

  avatarUrl?: string;

  accessToken?: string;

  refreshToken?: string;

  idToken?: string;

  expiresAt?: Date;

  scope?: string;
}