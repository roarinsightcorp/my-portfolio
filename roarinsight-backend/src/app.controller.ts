import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PrismaService } from './database/prisma.service';
import { Public } from './modules/identity/decorators/public.decorator';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  @ApiOperation({ summary: 'Health & database connectivity check' })
  async test() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      service: 'roarinsight-backend',
      status: 'ok',
      database: 'connected',
    };
  }
}
