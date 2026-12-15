import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import {
  InvoiceStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
} from '../../../generated/prisma/client';
import {
  buildPaginationMeta,
} from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../identity/services/email.service';
import { AuditService } from '../operations/audit.service';
import { NotificationsService } from '../operations/notifications.service';
import {
  AdminPaymentQueryDto,
  InitializePaymentDto,
  RefundPaymentDto,
} from './dto/commerce.dto';
import { PaymentGatewayClient } from './gateways/payment-gateway.client';
import { SupportService } from '../support/support.service';

const PAYMENT_LINK_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const INSTALLMENT_MONTHS = [1, 3, 6, 12] as const;

type InstallmentMonths = (typeof INSTALLMENT_MONTHS)[number];

function installmentSchedule(total: number, months: number): number[] {
  const baseAmount = Math.floor(total / months);
  const remainder = total % months;
  return Array.from(
    { length: months },
    (_, index) => baseAmount + (index < remainder ? 1 : 0),
  );
}

function installmentProgress(
  total: number,
  amountPaid: number,
  months: number,
  startedAt?: Date | null,
) {
  const schedule = installmentSchedule(total, months);
  let completedPayments = 0;
  let scheduledAmountPaid = 0;

  while (
    completedPayments < schedule.length &&
    scheduledAmountPaid + schedule[completedPayments] <= amountPaid
  ) {
    scheduledAmountPaid += schedule[completedPayments];
    completedPayments += 1;
  }

  const remaining = Math.max(0, total - amountPaid);
  const minimumPayment =
    completedPayments === schedule.length
      ? 0
      : Math.min(
          remaining,
          scheduledAmountPaid + schedule[completedPayments] - amountPaid,
        );

  let nextPaymentDueAt: Date | null = null;
  if (startedAt && completedPayments < schedule.length) {
    nextPaymentDueAt = new Date(startedAt);
    const dayOfMonth = nextPaymentDueAt.getDate();
    nextPaymentDueAt.setDate(1);
    nextPaymentDueAt.setMonth(nextPaymentDueAt.getMonth() + completedPayments);
    const lastDayOfMonth = new Date(
      nextPaymentDueAt.getFullYear(),
      nextPaymentDueAt.getMonth() + 1,
      0,
    ).getDate();
    nextPaymentDueAt.setDate(Math.min(dayOfMonth, lastDayOfMonth));
  }

  return { minimumPayment, nextPaymentDueAt };
}

function hashPaymentToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function isInstallmentMonths(value: number): value is InstallmentMonths {
  return INSTALLMENT_MONTHS.some((months) => months === value);
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly gatewayClient: PaymentGatewayClient,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
    @Optional() private readonly notifications?: NotificationsService,
    @Optional() private readonly auditService?: AuditService,
    @Optional() private readonly supportService?: SupportService,
  ) {}

  async listPayments(query: AdminPaymentQueryDto) {
    const { page, limit, search, status, provider } = query;
    const where: Prisma.PaymentWhereInput = {
      ...(status ? { status } : {}),
      ...(provider ? { provider } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: 'insensitive' } },
              {
                invoice: {
                  invoiceNumber: { contains: search, mode: 'insensitive' },
                },
              },
              {
                order: {
                  orderNumber: { contains: search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          provider: true,
          reference: true,
          providerTransactionId: true,
          amount: true,
          currency: true,
          status: true,
          paymentMethod: true,
          proofUrl: true,
          paidAt: true,
          createdAt: true,
          invoice: {
            select: {
              id: true,
              invoiceNumber: true,
              clientName: true,
              clientEmail: true,
            },
          },
          order: { select: { id: true, orderNumber: true } },
          user: { select: { id: true, email: true, username: true } },
        },
      }),
      this.prisma.payment.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async createPaymentLink(invoiceId: string) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }
    if (
      invoice.status === InvoiceStatus.PAID ||
      invoice.status === InvoiceStatus.CANCELLED ||
      invoice.status === InvoiceStatus.DRAFT ||
      invoice.amountDue <= invoice.amountPaid
    ) {
      throw new BadRequestException('This invoice has no remaining balance.');
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + PAYMENT_LINK_TTL_MS);
    const paymentUrl = new URL(
      `/pay/${token}`,
      this.getFrontendOrigin(),
    ).toString();
    this.emailService.assertConfigured();

    await this.prisma.invoice.update({
      where: { id: invoice.id },
      data: {
        paymentTokenHash: hashPaymentToken(token),
        paymentTokenExpiresAt: expiresAt,
      },
    });

    await this.emailService.sendPaymentLinkEmail(invoice.clientEmail, {
      customerName: invoice.clientName,
      invoiceNumber: invoice.invoiceNumber,
      currency: invoice.currency,
      amountRemaining: invoice.amountDue - invoice.amountPaid,
      paymentUrl,
      expiresAt,
    });

    return {
      invoiceNumber: invoice.invoiceNumber,
      paymentUrl,
      expiresAt,
      emailSentTo: invoice.clientEmail,
    };
  }

  async getPublicPaymentLink(token: string) {
    const invoice = await this.findInvoiceByPaymentToken(token);
    const amountRemaining = Math.max(0, invoice.amountDue - invoice.amountPaid);
    const paymentProviders = await this.gatewayClient.listPublicProviders(
      invoice.currency,
    );
    const paymentCount = await this.prisma.payment.count({
      where: { invoiceId: invoice.id },
    });
    const availablePlans = invoice.quoteId
      ? INSTALLMENT_MONTHS.filter(
          (months) => months === 1 || invoice.amountDue >= months,
        )
      : [1];
    const selectedInstallmentMonths = invoice.installmentMonths ?? 1;

    return {
      invoiceNumber: invoice.invoiceNumber,
      currency: invoice.currency,
      amountDue: invoice.amountDue,
      amountPaid: invoice.amountPaid,
      amountRemaining,
      status: invoice.status,
      lineItems: invoice.lineItems,
      dueDate: invoice.dueDate,
      expiresAt: invoice.paymentTokenExpiresAt,
      paymentProviders,
      defaultProvider: paymentProviders.find((provider) => provider.isDefault)
        ?.provider,
      installmentMonths: selectedInstallmentMonths,
      installmentPlanLocked: paymentCount > 0,
      installmentPlans: availablePlans.map((months) => ({
        months,
        minimumPayment:
          months === 1
            ? amountRemaining
            : installmentProgress(
                invoice.amountDue,
                invoice.amountPaid,
                months,
                invoice.installmentStartedAt,
              ).minimumPayment,
        nextPaymentDueAt:
          months === 1
            ? null
            : installmentProgress(
                invoice.amountDue,
                invoice.amountPaid,
                months,
                invoice.installmentStartedAt,
              ).nextPaymentDueAt,
      })),
    };
  }

  async initializePublicPaymentLink(
    token: string,
    requestedMonths?: number,
    requestedAmount?: number,
    requestedProvider?: PaymentProvider,
  ) {
    const invoice = await this.findInvoiceByPaymentToken(token);
    if (
      invoice.status === InvoiceStatus.PAID ||
      invoice.status === InvoiceStatus.CANCELLED ||
      invoice.amountDue <= invoice.amountPaid
    ) {
      throw new BadRequestException('This invoice has no remaining balance.');
    }

    const paymentCount = await this.prisma.payment.count({
      where: { invoiceId: invoice.id },
    });
    const installmentMonths = requestedMonths ?? invoice.installmentMonths ?? 1;
    if (!isInstallmentMonths(installmentMonths)) {
      throw new BadRequestException('Choose a supported payment plan.');
    }
    if (installmentMonths > 1 && !invoice.quoteId) {
      throw new BadRequestException(
        'Installment plans are only available for approved solution quotes.',
      );
    }
    if (installmentMonths > 1 && invoice.amountDue < installmentMonths) {
      throw new BadRequestException(
        'This invoice total is too small for the selected installment plan.',
      );
    }
    if (
      paymentCount > 0 &&
      (invoice.installmentMonths == null
        ? installmentMonths !== 1
        : installmentMonths !== invoice.installmentMonths)
    ) {
      throw new BadRequestException(
        'The payment plan cannot be changed after a payment attempt has started.',
      );
    }

    const amountRemaining = invoice.amountDue - invoice.amountPaid;
    const minimumPayment =
      installmentMonths === 1
        ? amountRemaining
        : installmentProgress(
            invoice.amountDue,
            invoice.amountPaid,
            installmentMonths,
            invoice.installmentStartedAt,
          ).minimumPayment;
    const amount = requestedAmount ?? minimumPayment;
    if (
      !Number.isInteger(amount) ||
      amount < minimumPayment ||
      amount > amountRemaining ||
      (installmentMonths === 1 && amount !== amountRemaining)
    ) {
      throw new BadRequestException(
        `Enter an amount between ${minimumPayment} and ${amountRemaining}.`,
      );
    }

    if (invoice.installmentMonths !== installmentMonths) {
      await this.prisma.invoice.update({
        where: { id: invoice.id },
        data: {
          installmentMonths,
          ...(invoice.amountPaid === 0 ? { installmentStartedAt: null } : {}),
        },
      });
    }

    const paymentProviders = await this.gatewayClient.listPublicProviders(
      invoice.currency,
    );
    const provider =
      requestedProvider ??
      paymentProviders.find((candidate) => candidate.isDefault)?.provider;
    if (!provider || !paymentProviders.some((candidate) => candidate.provider === provider)) {
      throw new BadRequestException(
        'Choose an enabled payment provider for this invoice currency.',
      );
    }

    const payment = await this.initializePayment(
      null,
      {
        invoiceId: invoice.id,
        provider,
        callbackUrl: new URL(
          `/pay/${token}`,
          this.getFrontendOrigin(),
        ).toString(),
      },
      amount,
    );
    return {
      reference: payment.reference,
      authorizationUrl: payment.authorizationUrl,
    };
  }

  async verifyPublicPaymentLink(token: string, reference: string) {
    const invoice = await this.findInvoiceByPaymentToken(token);
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
      select: { invoiceId: true, provider: true },
    });
    if (
      !payment ||
      payment.invoiceId !== invoice.id
    ) {
      throw new NotFoundException('Payment reference not found.');
    }
    const verified = await this.verifyGatewayPayment(reference);
    return {
      reference: verified.reference,
      amount: verified.amount,
      currency: verified.currency,
      status: verified.status,
      paidAt: verified.paidAt,
    };
  }

  async verifyUserPayment(reference: string, userId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
      include: {
        invoice: { select: { userId: true } },
        order: { select: { userId: true } },
      },
    });
    if (!payment) {
      throw new NotFoundException('Payment reference not found.');
    }
    if (
      payment.userId !== userId &&
      payment.invoice?.userId !== userId &&
      payment.order?.userId !== userId
    ) {
      throw new ForbiddenException('You cannot verify this payment.');
    }

    const verified = await this.verifyGatewayPayment(reference);
    return {
      reference: verified.reference,
      amount: verified.amount,
      currency: verified.currency,
      status: verified.status,
      paidAt: verified.paidAt,
    };
  }

  async initializePayment(
    userId: string | null,
    dto: InitializePaymentDto,
    amountOverride?: number,
  ) {
    if (Boolean(dto.invoiceId) === Boolean(dto.orderId)) {
      throw new BadRequestException(
        'Provide exactly one of invoiceId or orderId.',
      );
    }

    const invoice = dto.invoiceId
      ? await this.prisma.invoice.findUnique({ where: { id: dto.invoiceId } })
      : await this.prisma.invoice.findFirst({ where: { orderId: dto.orderId } });

    const order = dto.orderId
      ? await this.prisma.order.findUnique({ where: { id: dto.orderId } })
      : invoice?.orderId
        ? await this.prisma.order.findUnique({ where: { id: invoice.orderId } })
        : null;

    if (!invoice && !order) {
      throw new NotFoundException('Invoice or order not found.');
    }
    const isOwner =
      invoice?.userId === userId || order?.userId === userId;
    if (userId && !isOwner) {
      throw new ForbiddenException('You cannot pay this invoice or order.');
    }
    if (
      invoice?.status === InvoiceStatus.DRAFT ||
      invoice?.status === InvoiceStatus.CANCELLED ||
      invoice?.status === InvoiceStatus.PAID ||
      order?.orderStatus === OrderStatus.CANCELLED ||
      order?.orderStatus === OrderStatus.REFUNDED
    ) {
      throw new BadRequestException('This invoice or order is not payable.');
    }

    const amountRemaining = invoice
      ? Math.max(0, invoice.amountDue - invoice.amountPaid)
      : (order?.total ?? 0);

    if (amountRemaining <= 0) {
      throw new BadRequestException('Nothing left to pay.');
    }
    if (
      amountOverride !== undefined &&
      (!invoice ||
        !Number.isInteger(amountOverride) ||
        amountOverride <= 0 ||
        amountOverride > amountRemaining)
    ) {
      throw new BadRequestException('The payment amount is invalid.');
    }
    const amount = amountOverride ?? amountRemaining;

    const currency = invoice?.currency ?? order!.currency;
    const user = userId
      ? await this.prisma.user.findUnique({
          where: { id: userId },
          include: { profile: true },
        })
      : null;
    const email = invoice?.clientEmail ?? user?.email ?? 'client@roarinsight.com';
    const customerName =
      invoice?.clientName ??
      (user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : user?.username ?? 'Client');

    const reference = `RIC-PAY-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;
    const provider =
      dto.provider ?? (await this.gatewayClient.getDefaultProvider(currency));

    const gatewayResult = await this.gatewayClient.initialize(provider, {
      reference,
      amount,
      currency,
      email,
      customerName,
      callbackUrl: dto.callbackUrl,
      metadata: {
        invoiceId: invoice?.id,
        orderId: order?.id,
        userId,
      },
    });

    const payment = await this.prisma.payment.create({
      data: {
        orderId: order?.id,
        invoiceId: invoice?.id,
        userId: userId ?? undefined,
        provider,
        reference,
        providerTransactionId: gatewayResult.providerTransactionId,
        amount,
        currency,
        status: PaymentStatus.PENDING,
        authorizationUrl: gatewayResult.authorizationUrl,
        proofUrl: dto.proofUrl,
      },
    });

    return payment;
  }

  async verifyGatewayPayment(reference: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { reference },
    });
    if (!payment) {
      throw new NotFoundException('Payment reference not found.');
    }
    if (payment.status === PaymentStatus.SUCCESS) {
      return payment;
    }

    const result = await this.gatewayClient.verify(
      payment.provider,
      reference,
      payment.providerTransactionId,
    );
    if (!result.success) {
      await this.prisma.payment.updateMany({
        where: {
          id: payment.id,
          status: { notIn: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
        },
        data: { status: PaymentStatus.FAILED, metadata: result.raw as object },
      });
      throw new BadRequestException('Payment verification failed or incomplete.');
    }

    return this.settleSuccessfulPayment(
      payment.id,
      result.providerTransactionId,
      result.paymentMethod,
    );
  }

  async verifyManualPayment(paymentId: string, adminUserId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }
    if (payment.provider !== PaymentProvider.MANUAL) {
      throw new BadRequestException('Only MANUAL payments can be manually verified.');
    }
    if (payment.status === PaymentStatus.SUCCESS) {
      return payment;
    }

    return this.settleSuccessfulPayment(
      payment.id,
      undefined,
      'BANK_TRANSFER',
      adminUserId,
    );
  }

  async handleWebhook(
    provider: PaymentProvider,
    payload: Record<string, unknown>,
    rawBody: string,
    signature?: string,
    headers?: Record<string, string | string[] | undefined>,
  ) {
    if (provider === PaymentProvider.PAYSTACK) {
      if (!(await this.gatewayClient.verifyPaystackSignature(rawBody, signature))) {
        throw new UnauthorizedException('Invalid Paystack webhook signature.');
      }
      const event = payload.event as string | undefined;
      const data = payload.data as { reference?: string; id?: number; channel?: string; subscription_code?: string; subscription?: { subscription_code?: string }; plan?: { plan_code?: string } } | undefined;
      const supportReference = data?.reference?.startsWith('sup_') || data?.reference?.startsWith('sub_');
      const supportLifecycleEvent = ['subscription.create', 'subscription.not_renew', 'subscription.disable', 'invoice.payment_failed'].includes(event || '');
      if (this.supportService && (supportReference || supportLifecycleEvent || event === 'charge.success')) {
        await this.supportService.handlePaystackWebhook(Buffer.from(rawBody, 'utf8'), signature);
        if (supportReference || supportLifecycleEvent) return { received: true };
      }
      if (event === 'charge.success' && data?.reference) {
        if (supportReference) return { received: true };
        const payment = await this.prisma.payment.findUnique({
          where: { reference: data.reference },
        });
        if (payment && payment.status !== PaymentStatus.SUCCESS) {
          await this.settleSuccessfulPayment(
            payment.id,
            data.id ? String(data.id) : undefined,
            data.channel,
          );
        }
      } else if (event === 'charge.failed' && data?.reference) {
        await this.prisma.payment.updateMany({
          where: {
            reference: data.reference,
            status: {
              in: [PaymentStatus.PENDING, PaymentStatus.PROCESSING],
            },
          },
          data: {
            status: PaymentStatus.FAILED,
            metadata: payload as object,
          },
        });
      }
      return { received: true };
    }

    if (provider === PaymentProvider.FLUTTERWAVE) {
      if (!(await this.gatewayClient.verifyFlutterwaveSignature(signature))) {
        throw new UnauthorizedException('Invalid Flutterwave webhook signature.');
      }
      const data = payload.data as { tx_ref?: string; status?: string; id?: number; payment_type?: string } | undefined;
      if (data?.status === 'successful' && data?.tx_ref) {
        const payment = await this.prisma.payment.findUnique({
          where: { reference: data.tx_ref },
        });
        if (payment && payment.status !== PaymentStatus.SUCCESS) {
          await this.settleSuccessfulPayment(
            payment.id,
            data.id ? String(data.id) : undefined,
            data.payment_type,
          );
        }
      }
      return { received: true };
    }

    if (provider === PaymentProvider.OPAY) {
      if (!(await this.gatewayClient.verifyOpaySignature(rawBody, signature))) {
        throw new UnauthorizedException('Invalid OPay webhook signature.');
      }
      const data = payload.payload as { reference?: string; status?: string; orderNo?: string; payMethod?: string } | undefined;
      if (data?.status === 'SUCCESS' && data?.reference) {
        const payment = await this.prisma.payment.findUnique({
          where: { reference: data.reference },
        });
        if (payment && payment.status !== PaymentStatus.SUCCESS) {
          await this.settleSuccessfulPayment(
            payment.id,
            data.orderNo,
            data.payMethod,
          );
        }
      }
      return { received: true };
    }

    if (provider === PaymentProvider.PAYPAL) {
      if (
        !(await this.gatewayClient.verifyPaypalWebhookSignature(
          headers ?? {},
          payload,
        ))
      ) {
        throw new UnauthorizedException('Invalid PayPal webhook signature.');
      }
      const eventType = payload.event_type as string | undefined;
      const resource = payload.resource as
        | {
            id?: string;
            custom_id?: string;
            supplementary_data?: { related_ids?: { order_id?: string } };
          }
        | undefined;
      const reference = resource?.custom_id;
      const captureId = resource?.id;
      const orderId = resource?.supplementary_data?.related_ids?.order_id;
      const payment = reference
        ? await this.prisma.payment.findUnique({ where: { reference } })
        : orderId || captureId
          ? await this.prisma.payment.findFirst({
              where: {
                provider: PaymentProvider.PAYPAL,
                providerTransactionId: { in: [orderId, captureId].filter(Boolean) as string[] },
              },
            })
          : null;

      if (payment) {
        if (
          eventType === 'PAYMENT.CAPTURE.COMPLETED' &&
          payment.status !== PaymentStatus.SUCCESS
        ) {
          await this.settleSuccessfulPayment(payment.id, captureId, 'PAYPAL');
        } else if (
          eventType === 'PAYMENT.CAPTURE.DENIED' &&
          payment.status !== PaymentStatus.SUCCESS
        ) {
          await this.prisma.payment.update({
            where: { id: payment.id },
            data: { status: PaymentStatus.FAILED, metadata: payload as object },
          });
        } else if (
          eventType === 'PAYMENT.CAPTURE.REFUNDED' &&
          payment.status === PaymentStatus.SUCCESS
        ) {
          await this.applyRefundRecord(
            payment.id,
            null,
            payment.amount,
            'Refunded via PayPal webhook',
            captureId,
          );
        }
      }
      return { received: true };
    }

    throw new BadRequestException('Unsupported webhook provider.');
  }

  async refundPayment(
    paymentId: string,
    adminId: string,
    dto: RefundPaymentDto,
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
    });
    if (!payment) {
      throw new NotFoundException('Payment not found.');
    }
    if (payment.status !== PaymentStatus.SUCCESS) {
      throw new BadRequestException(
        'Only succeeded payments can be refunded.',
      );
    }
    const refundAmount = dto.amount ?? payment.amount;
    if (refundAmount <= 0 || refundAmount > payment.amount) {
      throw new BadRequestException(
        `Refund amount must be between 1 and ${payment.amount}.`,
      );
    }

    let providerRefundId: string | undefined;
    if (dto.dispatchToGateway) {
      const gatewayResult = await this.gatewayClient.executeGatewayRefund({
        provider: payment.provider,
        reference: payment.reference,
        providerTransactionId: payment.providerTransactionId,
        amount: refundAmount,
        currency: payment.currency,
        reason: dto.reason,
      });
      providerRefundId = gatewayResult.providerRefundId;
    }

    const updated = await this.applyRefundRecord(
      payment.id,
      adminId,
      refundAmount,
      dto.reason,
      providerRefundId,
    );
    await this.auditService
      ?.record({
        userId: adminId,
        action: 'PAYMENT_REFUNDED',
        entity: 'Payment',
        entityId: payment.id,
        newValue: {
          amount: refundAmount,
          reason: dto.reason ?? null,
          providerRefundId: providerRefundId ?? null,
        },
      })
      .catch(() => undefined);
    if (payment.userId) {
      await this.notifications
        ?.send({
          userId: payment.userId,
          type: 'PAYMENT_REFUNDED',
          title: 'Payment refunded',
          body: `Your payment (${payment.reference}) was refunded (${refundAmount} ${payment.currency}).`,
        })
        .catch(() => undefined);
    }
    return updated;
  }

  private async applyRefundRecord(
    paymentId: string,
    adminId: string | null,
    refundAmount: number,
    reason?: string,
    providerRefundId?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
      });
      const existingMeta =
        payment.metadata && typeof payment.metadata === 'object' && !Array.isArray(payment.metadata)
          ? (payment.metadata as Record<string, unknown>)
          : {};
      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.REFUNDED,
          verifiedById: adminId ?? payment.verifiedById,
          metadata: {
            ...existingMeta,
            refund: {
              amount: refundAmount,
              reason: reason ?? null,
              providerRefundId: providerRefundId ?? null,
              refundedAt: new Date().toISOString(),
            },
          },
        },
      });

      if (payment.invoiceId) {
        const invoice = await tx.invoice.findUnique({
          where: { id: payment.invoiceId },
        });
        if (invoice) {
          const nextPaid = Math.max(0, invoice.amountPaid - refundAmount);
          await tx.invoice.update({
            where: { id: invoice.id },
            data: {
              amountPaid: nextPaid,
              status:
                nextPaid === 0
                  ? InvoiceStatus.CANCELLED
                  : InvoiceStatus.PARTIALLY_PAID,
            },
          });
        }
      }

      if (payment.orderId) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: PaymentStatus.REFUNDED,
            orderStatus: OrderStatus.REFUNDED,
          },
        });
      }

      return updatedPayment;
    });
  }

  private async settleSuccessfulPayment(
    paymentId: string,
    providerTransactionId?: string,
    paymentMethod?: string,
    verifiedById?: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const claim = await tx.payment.updateMany({
        where: {
          id: paymentId,
          status: { notIn: [PaymentStatus.SUCCESS, PaymentStatus.REFUNDED] },
        },
        data: {
          status: PaymentStatus.SUCCESS,
          providerTransactionId,
          paymentMethod,
          verifiedById,
          paidAt: new Date(),
        },
      });
      if (claim.count === 0) {
        return tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
      }

      const payment = await tx.payment.findUniqueOrThrow({
        where: { id: paymentId },
      });

      if (payment.invoiceId) {
        const invoice = await tx.invoice.findUnique({
          where: { id: payment.invoiceId },
        });
        if (invoice) {
          const newAmountPaid = invoice.amountPaid + payment.amount;
          const fullyPaid = newAmountPaid >= invoice.amountDue;
          await tx.invoice.update({
            where: { id: invoice.id },
            data: {
              amountPaid: newAmountPaid,
              status: fullyPaid
                ? InvoiceStatus.PAID
                : InvoiceStatus.PARTIALLY_PAID,
              paidAt: fullyPaid ? new Date() : null,
              ...(invoice.installmentMonths &&
              invoice.installmentMonths > 1 &&
              newAmountPaid < invoice.amountDue &&
              !invoice.installmentStartedAt
                ? { installmentStartedAt: new Date() }
                : {}),
            },
          });
        }
      }

      if (payment.orderId) {
        const order = await tx.order.update({
          where: { id: payment.orderId },
          data: {
            paymentStatus: PaymentStatus.SUCCESS,
            orderStatus: OrderStatus.CONFIRMED,
          },
          include: { items: true },
        });

        for (const item of order.items) {
          if (item.courseId) {
            await tx.enrollment.upsert({
              where: {
                userId_courseId: {
                  userId: order.userId,
                  courseId: item.courseId,
                },
              },
              update: { orderId: order.id },
              create: {
                userId: order.userId,
                courseId: item.courseId,
                orderId: order.id,
              },
            });
          }
        }
      }

      await tx.analyticsEvent.create({
        data: {
          eventType: 'PAYMENT_SUCCEEDED',
          entityType: 'Payment',
          entityId: payment.id,
          userId: payment.userId,
          metadata: {
            provider: payment.provider,
            amount: payment.amount,
            currency: payment.currency,
          },
        },
      });

      return payment;
    });
  }

  private async findInvoiceByPaymentToken(token: string) {
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      throw new NotFoundException('Payment link not found or expired.');
    }
    const invoice = await this.prisma.invoice.findUnique({
      where: { paymentTokenHash: hashPaymentToken(token) },
    });
    if (
      !invoice ||
      !invoice.paymentTokenExpiresAt ||
      invoice.paymentTokenExpiresAt <= new Date()
    ) {
      throw new NotFoundException('Payment link not found or expired.');
    }
    return invoice;
  }

  private getFrontendOrigin(): string {
    const configuredUrl = this.configService.get<string>('app.frontendUrl');
    let frontendUrl: URL;
    try {
      if (!configuredUrl) throw new Error('Missing frontend URL.');
      frontendUrl = new URL(configuredUrl);
    } catch {
      throw new ServiceUnavailableException(
        'FRONTEND_URL must be configured as the public frontend origin.',
      );
    }

    if (
      !['http:', 'https:'].includes(frontendUrl.protocol) ||
      frontendUrl.username ||
      frontendUrl.password ||
      (this.configService.get<string>('app.environment') === 'production' &&
        frontendUrl.protocol !== 'https:')
    ) {
      throw new ServiceUnavailableException(
        'FRONTEND_URL must be a valid HTTPS origin in production.',
      );
    }

    return frontendUrl.origin;
  }
}
