import { ApiProperty } from '@nestjs/swagger';
import { IsString, MinLength } from 'class-validator';

export class UpdateAvatarDto {
  @ApiProperty({ example: 'https://cdn.roarinsight.com/avatars/u1.png' })
  @IsString()
  @MinLength(1)
  avatar: string;
}
