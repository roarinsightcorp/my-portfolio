import { Module } from '@nestjs/common';
import { PrismaModule } from '../../database/prisma.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PermissionsGuard } from './guards/permissions.guard';
import { RolesGuard } from './guards/roles.guard';
import { IdentityService } from './identity.service';
import { RepositoriesModule } from './repositories.module';
import { PasswordService } from './services/password.service';
import { UsersModule } from './users/users.module';

@Module({
  imports: [PrismaModule, RepositoriesModule, AuthModule, UsersModule],
  providers: [
    IdentityService,
    PasswordService,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
  ],
  exports: [
    IdentityService,
    PasswordService,
    RepositoriesModule,
    AuthModule,
    UsersModule,
    JwtAuthGuard,
    RolesGuard,
    PermissionsGuard,
  ],
})
export class IdentityModule {}
