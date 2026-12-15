import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProperty, ApiPropertyOptional, ApiTags } from '@nestjs/swagger';
import {
  IsObject,
  IsIn,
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
  @IsIn([
    'PAGE_VIEW', 'VIEW', 'PRODUCT_VIEW', 'SERVICE_VIEW', 'COURSE_VIEW',
    'PRODUCT_IMPRESSION', 'SERVICE_IMPRESSION', 'COURSE_IMPRESSION',
    'REFERRAL', 'REFERRAL_VISIT', 'REFERRAL_CLICK', 'REFERRAL_CLICKED',
    'RECOMMENDATION', 'RECOMMENDATION_CLICK', 'RECOMMENDATION_CLICKED',
    'CITATION', 'CITATION_CLICK', 'CITATION_CLICKED', 'CHAT', 'CHAT_STARTED',
    'CHAT_OPENED', 'CHAT_MESSAGE', 'REVIEW', 'REVIEW_CREATED', 'REVIEW_SUBMITTED',
    'LEAD_SUBMITTED', 'QUOTE_SUBMITTED', 'QUOTE_ACCEPTED', 'CART_ITEM_ADDED', 'CHECKOUT_STARTED',
    'COURSE_ENROLLED', 'PAYMENT_COMPLETED', 'CONTACT_CLICK', 'OUTBOUND_CLICK', 'SITE_SEARCH',
  ])
  eventType: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  entityType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  entityId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(100)
  sessionId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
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
    @Headers('user-agent') userAgent?: string,
  ) {
    if (/(bot|crawler|spider|headless|lighthouse|pagespeed)/i.test(userAgent ?? '')) {
      return { ignored: true };
    }
    return this.analyticsService.trackEvent({ ...dto, userId });
  }
}
