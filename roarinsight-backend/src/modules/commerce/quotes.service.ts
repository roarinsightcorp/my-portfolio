import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  InvoiceStatus,
  OrderStatus,
  PaymentStatus,
  PricingModel,
  QuoteItemType,
  QuoteStatus,
} from '../../../generated/prisma/client';
import { buildPaginationMeta, PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import { CatalogService } from '../catalog/catalog.service';
import { AdminUpdateQuoteDto, CreateSolutionQuoteDto } from './dto/commerce.dto';

function generateCode(prefix: string): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${date}-${suffix}`;
}

@Injectable()
export class QuotesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly catalogService: CatalogService,
  ) {}

  async createQuote(dto: CreateSolutionQuoteDto, userId?: string) {
    const estimate = await this.catalogService.buildConfigurationLines(dto);
    const customItems = dto.customItems ?? [];
    const hasCustom = estimate.hasCustomOrStartingPrice || customItems.length > 0;

    const quote = await this.prisma.solutionQuote.create({
      data: {
        quoteNumber: generateCode('RIC-Q'),
        userId,
        inquiryId: dto.inquiryId,
        clientName: dto.clientName.trim(),
        clientEmail: dto.clientEmail.trim().toLowerCase(),
        clientPhone: dto.clientPhone,
        companyName: dto.companyName,
        projectSummary: dto.projectSummary,
        solutionTemplateId: dto.solutionTemplateId,
        packageId: dto.packageId,
        currency: estimate.currency,
        status: QuoteStatus.SUBMITTED,
        estimatedOneTimeTotal: estimate.estimatedOneTimeTotal,
        estimatedMonthlyTotal: estimate.estimatedMonthlyTotal,
        hasCustomOrStartingPrice: hasCustom,
        notes: dto.notes,
        validUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        items: {
          create: [
            ...estimate.lines.map((line) => ({
              itemType: line.itemType,
              featureId: line.featureId,
              addonId: line.addonId,
              proServiceId: line.proServiceId,
              title: line.title,
              pricingModel: line.pricingModel,
              quantity: line.quantity,
              unitPriceNgn: line.unitPriceNgn,
              unitPriceUsd: line.unitPriceUsd,
              isStartingPrice: line.isStartingPrice,
            })),
            ...customItems.map((c) => ({
              itemType: QuoteItemType.CUSTOM,
              title: c.title,
              pricingModel: PricingModel.CUSTOM,
              quantity: c.quantity ?? 1,
              unitPriceNgn: 0,
              unitPriceUsd: 0,
              isStartingPrice: true,
              notes: c.notes,
            })),
          ],
        },
      },
      include: {
        items: true,
        solutionTemplate: true,
        package: true,
      },
    });

    await this.prisma.analyticsEvent.create({
      data: {
        eventType: 'QUOTE_SUBMITTED',
        entityType: 'SolutionQuote',
        entityId: quote.id,
        userId,
        metadata: {
          currency: quote.currency,
          estimatedOneTimeTotal: quote.estimatedOneTimeTotal,
          estimatedMonthlyTotal: quote.estimatedMonthlyTotal,
        },
      },
    });

    return quote;
  }

  async listMyQuotes(userId: string) {
    return this.prisma.solutionQuote.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        items: true,
        solutionTemplate: { select: { name: true, slug: true } },
        package: { select: { name: true } },
      },
    });
  }

  async listAllQuotes(query: PaginationQueryDto) {
    const { page, limit, search } = query;
    const where = search
      ? {
          OR: [
            { quoteNumber: { contains: search, mode: 'insensitive' as const } },
            { clientName: { contains: search, mode: 'insensitive' as const } },
            { clientEmail: { contains: search, mode: 'insensitive' as const } },
            { companyName: { contains: search, mode: 'insensitive' as const } },
          ],
        }
      : undefined;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.solutionQuote.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { items: true },
      }),
      this.prisma.solutionQuote.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async adminUpdateQuote(id: string, dto: AdminUpdateQuoteDto) {
    const quote = await this.prisma.solutionQuote.findUnique({ where: { id } });
    if (!quote) {
      throw new NotFoundException('Quote not found.');
    }
    return this.prisma.solutionQuote.update({
      where: { id },
      data: {
        status: dto.status,
        finalQuotedAmount: dto.finalQuotedAmount,
        adminNotes: dto.adminNotes,
        validUntil: dto.validUntil ? new Date(dto.validUntil) : undefined,
      },
      include: { items: true },
    });
  }

  async acceptAndConvertToOrder(
    quoteId: string,
    actorUserId: string,
    isAdmin: boolean,
  ) {
    const quote = await this.prisma.solutionQuote.findUnique({
      where: { id: quoteId },
      include: { items: true },
    });
    if (!quote) {
      throw new NotFoundException('Quote not found.');
    }
    if (!isAdmin && quote.userId !== actorUserId) {
      throw new ForbiddenException('You cannot accept this quote.');
    }
    if (quote.status === QuoteStatus.CONVERTED_TO_ORDER) {
      throw new BadRequestException('Quote has already been converted to an order.');
    }

    const total = quote.finalQuotedAmount ?? quote.estimatedOneTimeTotal;
    if (total <= 0) {
      throw new BadRequestException(
        'Quote total must be greater than zero before converting to an order.',
      );
    }

    const targetUserId = quote.userId ?? actorUserId;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber: generateCode('RIC-ORD'),
          userId: targetUserId,
          quoteId: quote.id,
          currency: quote.currency,
          subtotal: total,
          discount: 0,
          tax: 0,
          total,
          orderStatus: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          notes: `Converted from quote ${quote.quoteNumber}`,
          items: {
            create: quote.items.map((item) => {
              const unitPrice =
                quote.currency === 'USD' ? item.unitPriceUsd : item.unitPriceNgn;
              return {
                title: item.title,
                quantity: item.quantity,
                unitPrice,
                total: unitPrice * item.quantity,
              };
            }),
          },
        },
        include: { items: true },
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: generateCode('RIC-INV'),
          orderId: order.id,
          quoteId: quote.id,
          userId: targetUserId,
          clientName: quote.clientName,
          clientEmail: quote.clientEmail,
          currency: quote.currency,
          amountDue: total,
          status: InvoiceStatus.ISSUED,
          lineItems: quote.items.map((i) => ({
            title: i.title,
            quantity: i.quantity,
            pricingModel: i.pricingModel,
            unitPrice: quote.currency === 'USD' ? i.unitPriceUsd : i.unitPriceNgn,
          })),
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      });

      await tx.solutionQuote.update({
        where: { id: quote.id },
        data: { status: QuoteStatus.CONVERTED_TO_ORDER },
      });

      return { order, invoice };
    });
  }
}
