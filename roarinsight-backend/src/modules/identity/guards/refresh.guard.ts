import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { REFRESH_STRATEGY } from '../constants/jwt.constants';

@Injectable()
export class RefreshGuard extends AuthGuard(REFRESH_STRATEGY) {}
