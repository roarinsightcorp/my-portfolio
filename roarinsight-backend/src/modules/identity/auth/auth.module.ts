import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { RepositoriesModule } from '../repositories.module';
import { EmailService } from '../services/email.service';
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
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    TokenService,
    SessionsService,
    EmailService,
    AccessTokenStrategy,
    RefreshTokensStrategy,
  ],
  exports: [AuthService, TokenService, SessionsService],
})
export class AuthModule {}
