import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class RefreshTokensDto {
  @ApiPropertyOptional({
    description: 'Refresh token (can also be sent as Bearer token)',
  })
  @IsOptional()
  @IsString()
  refreshToken?: string;
}
