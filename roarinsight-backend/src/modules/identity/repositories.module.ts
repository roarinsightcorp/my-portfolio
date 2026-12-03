import { Module } from '@nestjs/common';

import { UserRepository } from './repositories/user.repository';
import { ProfileRepository } from './repositories/profile.repository';
import { RoleRepository } from './repositories/role.repository';
import { PermissionRepository } from './repositories/permission.repository';
import { UserRoleRepository } from './repositories/user-role.repository';
import { SessionRepository } from './repositories/session.repository';
import { AccountRepository } from './repositories/account.repository';
import { LoginHistoryRepository } from './repositories/login-history.repository';

@Module({
  providers: [
    UserRepository,
    ProfileRepository,
    RoleRepository,
    PermissionRepository,
    UserRoleRepository,
    SessionRepository,
    AccountRepository,
    LoginHistoryRepository,
  ],
  exports: [
    UserRepository,
    ProfileRepository,
    RoleRepository,
    PermissionRepository,
    UserRoleRepository,
    SessionRepository,
    AccountRepository,
    LoginHistoryRepository,
  ],
})
export class RepositoriesModule {}