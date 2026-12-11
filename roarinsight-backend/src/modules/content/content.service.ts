import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, PublishStatus } from '../../../generated/prisma/client';
import {
  buildPaginationMeta,
  PaginationQueryDto,
} from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateArticleDto,
  CreateCommentDto,
  CreateProjectDto,
  CreateServiceOfferingDto,
  UpdateArticleDto,
  UpdateProjectDto,
  UpdateServiceOfferingDto,
} from './dto/content.dto';

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  async getCompanyProfile() {
    const profile = await this.prisma.companyProfile.findFirst();
    if (!profile) {
      throw new NotFoundException('Company profile not configured.');
    }
    return profile;
  }

  async listServices(commercialCoreOnly?: boolean) {
    return this.prisma.serviceOffering.findMany({
      where: {
        isActive: true,
        ...(commercialCoreOnly ? { isCommercialCore: true } : {}),
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async listManagedServices() {
    return this.prisma.serviceOffering.findMany({
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
    });
  }

  async createManagedService(dto: CreateServiceOfferingDto) {
    return this.prisma.serviceOffering.create({ data: dto });
  }

  async updateManagedService(id: string, dto: UpdateServiceOfferingDto) {
    const service = await this.prisma.serviceOffering.findUnique({
      where: { id },
    });
    if (!service) {
      throw new NotFoundException('Service offering not found.');
    }
    return this.prisma.serviceOffering.update({ where: { id }, data: dto });
  }

  async deleteManagedService(id: string) {
    const service = await this.prisma.serviceOffering.findUnique({
      where: { id },
    });
    if (!service) {
      throw new NotFoundException('Service offering not found.');
    }
    return this.prisma.serviceOffering.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listProjects(category?: string, featuredOnly?: boolean) {
    return this.prisma.projectShowcase.findMany({
      where: {
        published: true,
        ...(category ? { category } : {}),
        ...(featuredOnly ? { featured: true } : {}),
      },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getProjectBySlug(slug: string) {
    const project = await this.prisma.projectShowcase.findUnique({
      where: { slug },
    });
    if (!project || !project.published) {
      throw new NotFoundException('Project not found.');
    }
    return project;
  }

  async listManagedProjects() {
    return this.prisma.projectShowcase.findMany({
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createProject(dto: CreateProjectDto) {
    return this.prisma.projectShowcase.create({
      data: {
        slug: dto.slug,
        title: dto.title,
        category: dto.category,
        projectStatus: dto.projectStatus,
        evidenceLevel: dto.evidenceLevel,
        summary: dto.summary,
        problem: dto.problem,
        solution: dto.solution,
        architecture: dto.architecture,
        stack: dto.stack,
        featured: dto.featured ?? false,
        published: dto.published ?? true,
        sortOrder: dto.sortOrder ?? 0,
        year: dto.year,
      },
    });
  }

  async updateProject(id: string, dto: UpdateProjectDto) {
    const project = await this.prisma.projectShowcase.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found.');
    }
    return this.prisma.projectShowcase.update({
      where: { id },
      data: dto,
    });
  }

  async deleteProject(id: string) {
    const project = await this.prisma.projectShowcase.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found.');
    }
    return this.prisma.projectShowcase.delete({ where: { id } });
  }

  async listCategories() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, slug: true, description: true },
    });
  }

  async listArticles(query: PaginationQueryDto, categorySlug?: string) {
    const { page, limit, search } = query;
    const where: Prisma.ArticleWhereInput = {
      status: PublishStatus.PUBLISHED,
      deletedAt: null,
      ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { excerpt: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: true,
          author: { select: { id: true, username: true } },
        },
      }),
      this.prisma.article.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async getArticleBySlug(slug: string) {
    const article = await this.prisma.article.findUnique({
      where: { slug },
      include: {
        category: true,
        author: { select: { id: true, username: true } },
        comments: {
          where: { deletedAt: null, approved: true },
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, username: true } } },
        },
      },
    });

    if (!article || article.deletedAt || article.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Article not found.');
    }

    await this.prisma.article.update({
      where: { id: article.id },
      data: { views: { increment: 1 } },
    });

    return article;
  }

  async createArticle(authorId: string, dto: CreateArticleDto) {
    return this.prisma.article.create({
      data: {
        slug: dto.slug,
        title: dto.title,
        excerpt: dto.excerpt,
        content: dto.content,
        categoryId: dto.categoryId,
        coverImage: dto.coverImage,
        status: dto.status ?? PublishStatus.DRAFT,
        publishedAt:
          dto.status === PublishStatus.PUBLISHED ? new Date() : undefined,
        readingTime: dto.readingTime,
        authorId,
      },
    });
  }

  async listAuthorArticles(authorId: string) {
    return this.prisma.article.findMany({
      where: { authorId, deletedAt: null },
      orderBy: { updatedAt: 'desc' },
      include: {
        category: { select: { id: true, name: true } },
        _count: { select: { comments: true } },
      },
    });
  }

  async updateAuthorArticle(
    id: string,
    authorId: string,
    dto: UpdateArticleDto,
  ) {
    const article = await this.prisma.article.findUnique({ where: { id } });
    if (!article || article.deletedAt) {
      throw new NotFoundException('Article not found.');
    }
    if (article.authorId !== authorId) {
      throw new ForbiddenException('You can only edit your own articles.');
    }

    const status = dto.status ?? article.status;
    return this.prisma.article.update({
      where: { id },
      data: {
        ...dto,
        ...(status === PublishStatus.PUBLISHED
          ? { publishedAt: article.publishedAt ?? new Date() }
          : status === PublishStatus.DRAFT
            ? { publishedAt: null }
            : {}),
      },
    });
  }

  async deleteAuthorArticle(id: string, authorId: string) {
    const article = await this.prisma.article.findUnique({ where: { id } });
    if (!article || article.deletedAt) {
      throw new NotFoundException('Article not found.');
    }
    if (article.authorId !== authorId) {
      throw new ForbiddenException('You can only archive your own articles.');
    }

    return this.prisma.article.update({
      where: { id },
      data: { status: PublishStatus.ARCHIVED, deletedAt: new Date() },
    });
  }

  async addComment(articleId: string, userId: string, dto: CreateCommentDto) {
    const article = await this.prisma.article.findUnique({
      where: { id: articleId },
    });
    if (!article || article.deletedAt) {
      throw new NotFoundException('Article not found.');
    }
    return this.prisma.comment.create({
      data: {
        articleId,
        userId,
        body: dto.body.trim(),
      },
    });
  }
}
