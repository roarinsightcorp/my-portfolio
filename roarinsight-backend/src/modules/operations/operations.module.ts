import { Global, Module } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { AuditService } from './audit.service';
import { NotificationsService } from './notifications.service';
import { OperationsController } from './operations.controller';

@Global()
@Module({
  controllers: [OperationsController],
  providers: [NotificationsService, AuditService, AnalyticsService],
  exports: [NotificationsService, AuditService, AnalyticsService],
})
export class OperationsModule {}
