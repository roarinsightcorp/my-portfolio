import {
  ApiProperty,
  ApiPropertyOptional,
  PartialType,
} from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { Currency, PricingModel } from '../../../../generated/prisma/client';

export class EstimateFeatureSelectionDto {
  @ApiProperty()
  @IsString()
  featureId: string;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number = 1;
}

export class EstimateConfigurationDto {
  @ApiPropertyOptional({ enum: Currency, default: Currency.NGN })
  @IsOptional()
  @IsEnum(Currency)
  currency: Currency = Currency.NGN;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  solutionTemplateId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  packageId?: string;

  @ApiPropertyOptional({ type: [EstimateFeatureSelectionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EstimateFeatureSelectionDto)
  features?: EstimateFeatureSelectionDto[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  addonIds?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  proServiceIds?: string[];
}

export class CreateCatalogFeatureDto {
  @ApiProperty()
  @IsString()
  categoryId: string;

  @ApiProperty()
  @IsString()
  slug: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsInt()
  @Min(0)
  priceNgn: number;

  @ApiProperty()
  @IsInt()
  @Min(0)
  priceUsd: number;

  @ApiPropertyOptional({ enum: PricingModel, default: PricingModel.ONE_TIME })
  @IsOptional()
  @IsEnum(PricingModel)
  pricingModel?: PricingModel;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isStartingPrice?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  billingUnit?: string;

  @ApiProperty()
  @IsString()
  includes: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

export class CreateProfessionalServiceDto {
  @ApiProperty()
  @IsString()
  slug: string;

  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty({ minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceNgn: number;

  @ApiProperty({ minimum: 0 })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceUsd: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isStartingPrice?: boolean;

  @ApiProperty()
  @IsString()
  billingScope: string;

  @ApiPropertyOptional({ enum: PricingModel })
  @IsOptional()
  @IsEnum(PricingModel)
  pricingModel?: PricingModel;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class UpdateProfessionalServiceDto extends PartialType(
  CreateProfessionalServiceDto,
) {}
