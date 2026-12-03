import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { CatalogService } from './catalog.service';
import {
  CreateCatalogFeatureDto,
  CreateProfessionalServiceDto,
  EstimateConfigurationDto,
  UpdateProfessionalServiceDto,
} from './dto/catalog.dto';

@ApiTags('Catalogue & Solution Configurator')
@Controller('catalog')
export class CatalogController {
  constructor(private readonly catalogService: CatalogService) {}

  @Public()
  @Get('features')
  @ApiOperation({ summary: 'Get modular feature pricing catalogue grouped by category' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'search', required: false })
  getFeatureCatalogue(
    @Query('category') category?: string,
    @Query('search') search?: string,
  ) {
    return this.catalogService.getFeatureCatalogue(category, search);
  }

  @Public()
  @Get('solutions')
  @ApiOperation({ summary: 'List all 10 Master Catalogue solution templates with packages & add-ons' })
  listSolutions() {
    return this.catalogService.listSolutions();
  }

  @Public()
  @Get('solutions/:slug')
  @ApiOperation({ summary: 'Get solution template details by slug' })
  getSolution(@Param('slug') slug: string) {
    return this.catalogService.getSolutionBySlug(slug);
  }

  @Public()
  @Get('professional-services')
  @ApiOperation({ summary: 'List catalogue-wide professional services' })
  listProfessionalServices() {
    return this.catalogService.listProfessionalServices();
  }

  @ApiBearerAuth()
  @Permissions('content.services.read')
  @Get('management/professional-services')
  @ApiOperation({ summary: 'List all priced services for managers' })
  listManagedProfessionalServices() {
    return this.catalogService.listManagedProfessionalServices();
  }

  @ApiBearerAuth()
  @Permissions('content.services.create')
  @Post('management/professional-services')
  @ApiOperation({ summary: 'Create a priced service' })
  createManagedProfessionalService(
    @Body() dto: CreateProfessionalServiceDto,
  ) {
    return this.catalogService.createManagedProfessionalService(dto);
  }

  @ApiBearerAuth()
  @Permissions('content.services.update')
  @Patch('management/professional-services/:id')
  @ApiOperation({ summary: 'Update a priced service' })
  updateManagedProfessionalService(
    @Param('id') id: string,
    @Body() dto: UpdateProfessionalServiceDto,
  ) {
    return this.catalogService.updateManagedProfessionalService(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('content.services.delete')
  @Delete('management/professional-services/:id')
  @ApiOperation({ summary: 'Deactivate a priced service' })
  deleteManagedProfessionalService(@Param('id') id: string) {
    return this.catalogService.deleteManagedProfessionalService(id);
  }

  @Public()
  @Post('estimate')
  @ApiOperation({ summary: 'Calculate an indicative NGN/USD estimate from selected package, features & add-ons' })
  estimate(@Body() dto: EstimateConfigurationDto) {
    return this.catalogService.buildConfigurationLines(dto);
  }

  @ApiBearerAuth()
  @Permissions('catalog.features.create')
  @Post('features')
  @ApiOperation({ summary: 'Add a new modular feature to the catalogue (Admin)' })
  createFeature(@Body() dto: CreateCatalogFeatureDto) {
    return this.catalogService.createFeature(dto);
  }
}
