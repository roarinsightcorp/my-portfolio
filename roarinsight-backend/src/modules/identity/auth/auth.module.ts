import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { EmailModule } from '../email.module';
import { RepositoriesModule } from '../repositories.module';
import { PasswordService } from '../services/password.service';
import { SessionsService } from '../services/sessions.service';
import { TokenService } from '../services/token.service';
import { AccessTokenStrategy } from '../strategies/access-token.strategy';
import { RefreshTokensStrategy } from '../strategies/refresh-tokens.strategy';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
    RepositoriesModule,
    EmailModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    SessionsService,
    AccessTokenStrategy,
    RefreshTokensStrategy,
  ],
  exports: [AuthService, TokenService, SessionsService],
})
export class AuthModule {}
