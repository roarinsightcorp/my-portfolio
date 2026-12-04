import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsString, Max, MaxLength, Min, Matches } from 'class-validator';

export class ProductFileUploadDto {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @MaxLength(255)
  filename: string;

  @ApiProperty({ example: 'application/pdf' })
  @IsString()
  @MaxLength(120)
  contentType: string;

  @ApiProperty({ minimum: 1, maximum: 104857600 })
  @IsInt()
  @Min(1)
  @Max(104857600)
  fileSize: number;
}

export class ProductFileCompleteDto extends ProductFileUploadDto {
  @ApiProperty()
  @IsString()
  @Matches(/^products\/[a-zA-Z0-9_-]+\/[0-9a-f-]{36}$/i)
  objectKey: string;

  @ApiProperty()
  @IsString()
  @MaxLength(40)
  version: string;
}

export class LessonVideoUploadDto {
  @ApiProperty({ maxLength: 255 })
  @IsString()
  @MaxLength(255)
  filename: string;
}
