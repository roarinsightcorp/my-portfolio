import { PrismaService } from '../../../database/prisma.service';

export abstract class BaseRepository {
  constructor(
    protected readonly prisma: PrismaService,
  ) {}

  protected get paginationDefaults() {
    return {
      page: 1,
      limit: 20,
    };
  }

  protected getSkip(page: number, limit: number) {
    return (page - 1) * limit;
  }

  protected buildPagination(
    page: number,
    limit: number,
    total: number,
  ) {
    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    };
  }

  protected now() {
    return new Date();
  }
}