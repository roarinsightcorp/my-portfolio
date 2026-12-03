import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  NotificationChannel,
  NotificationStatus,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async send(input: {
    userId: string;
    title: string;
    body: string;
    channel?: NotificationChannel;
    type?: string;
    metadata?: Record<string, unknown>;
  }) {
    const channel = input.channel ?? NotificationChannel.IN_APP;
    const notification = await this.prisma.notification.create({
      data: {
        userId: input.userId,
        channel,
        title: input.title,
        body: input.body,
        type: input.type ?? 'SYSTEM',
        status:
          channel === NotificationChannel.IN_APP
            ? NotificationStatus.SENT
            : NotificationStatus.PENDING,
        metadata: input.metadata as object | undefined,
      },
    });

    if (channel !== NotificationChannel.IN_APP) {
      this.logger.log(
        `[Notification:${channel}] userId=${input.userId} title="${input.title}"`,
      );
    }

    return notification;
  }

  async listForUser(userId: string) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markAsRead(userId: string, notificationId: string) {
    const existing = await this.prisma.notification.findUnique({
      where: { id: notificationId },
    });
    if (!existing || existing.userId !== userId) {
      throw new NotFoundException('Notification not found.');
    }

    return this.prisma.notification.update({
      where: { id: notificationId },
      data: {
        status: NotificationStatus.READ,
        readAt: new Date(),
      },
    });
  }
}
