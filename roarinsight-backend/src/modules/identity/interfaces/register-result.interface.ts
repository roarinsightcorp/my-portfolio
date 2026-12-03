// interfaces/authentication/register-result.interface.ts

import { AuthenticatedUser } from './authenticated-user.interface';

export interface RegisterResult {
  user: Pick<
    AuthenticatedUser,
    'id' | 'email' | 'username' | 'status' | 'roles'
  >;

  requiresEmailVerification: boolean;
}
