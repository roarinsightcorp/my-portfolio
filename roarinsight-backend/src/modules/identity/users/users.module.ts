import { Module } from '@nestjs/common';
import { RepositoriesModule } from '../repositories.module';
import { PasswordService } from '../services/password.service';
import { RolesService } from '../services/roles.service';
import { SessionsService } from '../services/sessions.service';
import { UserService } from '../services/user.service';
import { UsersController } from './users.controller';

@Module({
  imports: [RepositoriesModule],
  controllers: [UsersController],
  providers: [UserService, RolesService, SessionsService, PasswordService],
  exports: [UserService, RolesService],
})
export class UsersModule {}
