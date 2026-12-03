import { Injectable, NotFoundException } from '@nestjs/common';
import { InquiryType, Prisma } from '../../../generated/prisma/client';
import { buildPaginationMeta } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateInquiryDto,
  InquiryFilterQueryDto,
  UpdateInquiryDto,
} from './dto/inquiry.dto';

@Injectable()
export class InquiriesService {
  constructor(private readonly prisma: PrismaService) {}

  async submit(dto: CreateInquiryDto, userId?: string) {
    const inquiry = await this.prisma.contactInquiry.create({
      data: {
        type: dto.type ?? InquiryType.GENERAL,
        name: dto.name.trim(),
        email: dto.email.trim().toLowerCase(),
        phone: dto.phone,
        company: dto.company,
        audienceType: dto.audienceType,
        subject: dto.subject.trim(),
        message: dto.message.trim(),
        userId,
      },
    });

    await this.prisma.analyticsEvent.create({
      data: {
        eventType: 'INQUIRY_SUBMITTED',
        entityType: 'ContactInquiry',
        entityId: inquiry.id,
        userId,
        metadata: { type: inquiry.type },
      },
    });

    return inquiry;
  }

  async list(query: InquiryFilterQueryDto) {
    const { page, limit, search, status, type } = query;
    const where: Prisma.ContactInquiryWhereInput = {
      ...(status ? { status } : {}),
      ...(type ? { type } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { subject: { contains: search, mode: 'insensitive' } },
              { company: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.contactInquiry.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          assignedTo: { select: { id: true, username: true, email: true } },
        },
      }),
      this.prisma.contactInquiry.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async findById(id: string) {
    const inquiry = await this.prisma.contactInquiry.findUnique({
      where: { id },
      include: { quotes: true },
    });
    if (!inquiry) {
      throw new NotFoundException('Inquiry not found.');
    }
    return inquiry;
  }

  async update(id: string, dto: UpdateInquiryDto) {
    await this.findById(id);
    return this.prisma.contactInquiry.update({
      where: { id },
      data: dto,
    });
  }
}
