// interfaces/authentication/login-result.interface.ts

import { AuthenticatedUser } from './authenticated-user.interface';
import { TokenPair } from './token-pair.interface';

export interface LoginResult {
  user: AuthenticatedUser;

  tokens: TokenPair;

  sessionId: string;

  expiresIn: number;
}