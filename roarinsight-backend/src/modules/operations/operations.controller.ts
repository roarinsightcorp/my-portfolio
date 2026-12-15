import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import {
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { AnalyticsService } from './analytics.service';
import { AuditService } from './audit.service';
import { NotificationsService } from './notifications.service';

class TrackEventDto {
  @ApiProperty()
  @IsString()
  eventType: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  path?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

@ApiTags('Operations: Notifications, Audit & Analytics')
@Controller('operations')
export class OperationsController {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly auditService: AuditService,
    private readonly analyticsService: AnalyticsService,
  ) {}

  @ApiBearerAuth()
  @Get('notifications')
  @ApiOperation({ summary: 'List notifications for current user' })
  myNotifications(@CurrentUser('id') userId: string) {
    return this.notificationsService.listForUser(userId);
  }

  @ApiBearerAuth()
  @Patch('notifications/:id/read')
  @ApiOperation({ summary: 'Mark notification as read' })
  markRead(
    @CurrentUser('id') userId: string,
    @Param('id') id: string,
  ) {
    return this.notificationsService.markAsRead(userId, id);
  }

  @ApiBearerAuth()
  @Permissions('administration.audit.read')
  @Get('audit-logs')
  @ApiOperation({ summary: 'List system audit logs (Admin)' })
  auditLogs(@Query() query: PaginationQueryDto) {
    return this.auditService.listLogs(query);
  }

  @ApiBearerAuth()
  @Permissions('analytics.dashboard.view')
  @Get('analytics/summary')
  @ApiOperation({ summary: 'Get executive business & revenue summary (Admin)' })
  analyticsSummary() {
    return this.analyticsService.getExecutiveSummary();
  }

  @ApiBearerAuth()
  @Permissions('analytics.dashboard.view')
  @Get('analytics/catalog')
  @ApiOperation({ summary: 'Get catalog performance and cross-offering correlations' })
  catalogAnalytics() {
    return this.analyticsService.getCatalogBusinessIntelligence();
  }

  @ApiBearerAuth()
  @Permissions('analytics.dashboard.view')
  @Get('analytics/traffic')
  @ApiOperation({ summary: 'Get attributed visitor traffic and campaign performance' })
  trafficAnalytics(@Query('days') days?: string) {
    const parsed = Number(days);
    return this.analyticsService.getTrafficBusinessIntelligence(parsed);
  }

  @Public()
  @Post('analytics/events')
  @ApiOperation({ summary: 'Track a frontend or platform analytics event' })
  trackEvent(
    @Body() dto: TrackEventDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.analyticsService.trackEvent({ ...dto, userId });
  }
}
