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
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { Roles } from '../identity/decorators/roles.decorator';
import { RoleName } from '../../common/constants/roles';
import { ContentService } from './content.service';
import {
  CreateArticleDto,
  CreateCommentDto,
  CreateProjectDto,
  CreateServiceOfferingDto,
  UpdateArticleDto,
  UpdateProjectDto,
  UpdateServiceOfferingDto,
} from './dto/content.dto';

@ApiTags('Brand, Portfolio & CMS')
@Controller('content')
export class ContentController {
  constructor(private readonly contentService: ContentService) {}

  @Public()
  @Get('company')
  @ApiOperation({ summary: 'Get RoarInsightCorp brand profile, contact, and 8-step process' })
  getCompanyProfile() {
    return this.contentService.getCompanyProfile();
  }

  @Public()
  @Get('services')
  @ApiOperation({ summary: 'List RoarInsightCorp service offerings' })
  @ApiQuery({ name: 'coreOnly', required: false, type: Boolean })
  listServices(@Query('coreOnly') coreOnly?: string) {
    return this.contentService.listServices(coreOnly === 'true');
  }

  @ApiBearerAuth()
  @Permissions('content.services.read')
  @Get('management/services')
  @ApiOperation({ summary: 'List all service offerings for managers' })
  listManagedServices() {
    return this.contentService.listManagedServices();
  }

  @ApiBearerAuth()
  @Permissions('content.services.create')
  @Post('management/services')
  @ApiOperation({ summary: 'Create a service offering' })
  createManagedService(@Body() dto: CreateServiceOfferingDto) {
    return this.contentService.createManagedService(dto);
  }

  @ApiBearerAuth()
  @Permissions('content.services.update')
  @Patch('management/services/:id')
  @ApiOperation({ summary: 'Update a service offering' })
  updateManagedService(
    @Param('id') id: string,
    @Body() dto: UpdateServiceOfferingDto,
  ) {
    return this.contentService.updateManagedService(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('content.services.delete')
  @Delete('management/services/:id')
  @ApiOperation({ summary: 'Deactivate a service offering' })
  deleteManagedService(@Param('id') id: string) {
    return this.contentService.deleteManagedService(id);
  }

  @Public()
  @Get('projects')
  @ApiOperation({ summary: 'List verified & showcased projects' })
  @ApiQuery({ name: 'category', required: false })
  @ApiQuery({ name: 'featured', required: false, type: Boolean })
  listProjects(
    @Query('category') category?: string,
    @Query('featured') featured?: string,
  ) {
    return this.contentService.listProjects(category, featured === 'true');
  }

  @Public()
  @Get('projects/:slug')
  @ApiOperation({ summary: 'Get project showcase details by slug' })
  getProject(@Param('slug') slug: string) {
    return this.contentService.getProjectBySlug(slug);
  }

  @ApiBearerAuth()
  @Permissions('content.projects.read')
  @Get('management/projects')
  @ApiOperation({ summary: 'List all project showcases for managers' })
  listManagedProjects() {
    return this.contentService.listManagedProjects();
  }

  @ApiBearerAuth()
  @Permissions('content.projects.create')
  @Post('projects')
  @ApiOperation({ summary: 'Create a project showcase entry (Admin)' })
  createProject(@Body() dto: CreateProjectDto) {
    return this.contentService.createProject(dto);
  }

  @ApiBearerAuth()
  @Permissions('content.projects.update')
  @Patch('projects/:id')
  @ApiOperation({ summary: 'Update a project showcase entry (Admin)' })
  updateProject(@Param('id') id: string, @Body() dto: UpdateProjectDto) {
    return this.contentService.updateProject(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('content.projects.delete')
  @Delete('projects/:id')
  @ApiOperation({ summary: 'Delete a project showcase entry (Admin)' })
  deleteProject(@Param('id') id: string) {
    return this.contentService.deleteProject(id);
  }

  @Public()
  @Get('categories')
  @ApiOperation({ summary: 'List journal article categories' })
  listCategories() {
    return this.contentService.listCategories();
  }

  @Public()
  @Get('articles')
  @ApiOperation({ summary: 'List published articles' })
  @ApiQuery({ name: 'category', required: false })
  listArticles(
    @Query() query: PaginationQueryDto,
    @Query('category') category?: string,
  ) {
    return this.contentService.listArticles(query, category);
  }

  @Public()
  @Get('articles/:slug')
  @ApiOperation({ summary: 'Get published article by slug' })
  getArticle(@Param('slug') slug: string) {
    return this.contentService.getArticleBySlug(slug);
  }

  @ApiBearerAuth()
  @Permissions('content.articles.create')
  @Post('articles')
  @ApiOperation({ summary: 'Create a new article (Author/Admin)' })
  createArticle(
    @CurrentUser('id') authorId: string,
    @Body() dto: CreateArticleDto,
  ) {
    return this.contentService.createArticle(authorId, dto);
  }

  @ApiBearerAuth()
  @Permissions('content.articles.read')
  @Roles(RoleName.AUTHOR, RoleName.ADMIN)
  @Get('author/articles')
  @ApiOperation({ summary: 'List articles owned by the current author' })
  listAuthorArticles(@CurrentUser('id') authorId: string) {
    return this.contentService.listAuthorArticles(authorId);
  }

  @ApiBearerAuth()
  @Permissions('content.articles.update')
  @Roles(RoleName.AUTHOR, RoleName.ADMIN)
  @Patch('author/articles/:id')
  @ApiOperation({ summary: 'Update an article owned by the current author' })
  updateAuthorArticle(
    @Param('id') id: string,
    @CurrentUser('id') authorId: string,
    @Body() dto: UpdateArticleDto,
  ) {
    return this.contentService.updateAuthorArticle(id, authorId, dto);
  }

  @ApiBearerAuth()
  @Permissions('content.articles.delete')
  @Roles(RoleName.AUTHOR, RoleName.ADMIN)
  @Delete('author/articles/:id')
  @ApiOperation({ summary: 'Archive an article owned by the current author' })
  deleteAuthorArticle(
    @Param('id') id: string,
    @CurrentUser('id') authorId: string,
  ) {
    return this.contentService.deleteAuthorArticle(id, authorId);
  }

  @ApiBearerAuth()
  @Post('articles/:id/comments')
  @ApiOperation({ summary: 'Post a comment on an article' })
  addComment(
    @Param('id') articleId: string,
    @CurrentUser('id') userId: string,
    @Body() dto: CreateCommentDto,
  ) {
    return this.contentService.addComment(articleId, userId, dto);
  }
}
