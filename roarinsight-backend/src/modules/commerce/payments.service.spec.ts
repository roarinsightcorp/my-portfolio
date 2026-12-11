import { ConfigService } from '@nestjs/config';
import {
  BadRequestException,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'crypto';
import {
  Currency,
  PaymentProvider,
  PaymentStatus,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../identity/services/email.service';
import { PaymentGatewayClient } from './gateways/payment-gateway.client';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  const payment = {
    id: 'payment-1',
    orderId: 'order-1',
    invoiceId: 'invoice-1',
    userId: 'customer-1',
    provider: PaymentProvider.PAYSTACK,
    reference: 'RIC-PAY-1',
    amount: 12500,
    currency: Currency.NGN,
    status: PaymentStatus.PENDING,
  };
  const invoice = {
    id: 'invoice-1',
    amountDue: 12500,
    amountPaid: 0,
  };
  let paymentStatus: PaymentStatus;
  let service: PaymentsService;
  let prisma: {
    payment: { findUnique: jest.Mock; create: jest.Mock; count: jest.Mock };
    invoice: { findUnique: jest.Mock; update: jest.Mock };
    user: { findUnique: jest.Mock };
    $transaction: jest.Mock;
  };
  let transaction: {
    payment: { update: jest.Mock; updateMany: jest.Mock; findUniqueOrThrow: jest.Mock };
    invoice: { findUnique: jest.Mock; update: jest.Mock };
    order: { update: jest.Mock };
    enrollment: { upsert: jest.Mock };
    analyticsEvent: { create: jest.Mock };
  };
  let gateway: {
    verifyPaystackSignature: jest.Mock;
    verify: jest.Mock;
    initialize: jest.Mock;
    listPublicProviders: jest.Mock;
    getDefaultProvider: jest.Mock;
  };
  let emailService: {
    assertConfigured: jest.Mock;
    sendPaymentLinkEmail: jest.Mock;
  };

  beforeEach(() => {
    jest.clearAllMocks();
    paymentStatus = PaymentStatus.PENDING;

    transaction = {
      payment: {
        update: jest.fn(async ({ data }) => ({ ...payment, ...data })),
        updateMany: jest.fn(async () => {
          if (
            paymentStatus === PaymentStatus.SUCCESS ||
            paymentStatus === PaymentStatus.REFUNDED
          ) {
            return { count: 0 };
          }
          paymentStatus = PaymentStatus.SUCCESS;
          return { count: 1 };
        }),
        findUniqueOrThrow: jest.fn(async () => ({
          ...payment,
          status: paymentStatus,
        })),
      },
      invoice: {
        findUnique: jest.fn(async () => invoice),
        update: jest.fn(async ({ data }) => ({ ...invoice, ...data })),
      },
      order: {
        update: jest.fn(async () => ({ id: 'order-1', items: [] })),
      },
      enrollment: { upsert: jest.fn() },
      analyticsEvent: { create: jest.fn() },
    };

    prisma = {
      payment: {
        findUnique: jest.fn(async () => ({
          ...payment,
          status: paymentStatus,
        })),
        create: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        updateMany: jest.fn(async ({ where, data }) => {
          const currentStatus = paymentStatus;
          if (
            where.status?.in &&
            !where.status.in.includes(currentStatus)
          ) {
            return { count: 0 };
          }
          if (
            where.status?.notIn &&
            where.status.notIn.includes(currentStatus)
          ) {
            return { count: 0 };
          }
          paymentStatus = data.status;
          return { count: 1 };
        }),
      },
      invoice: {
        findUnique: jest.fn(async () => ({
          ...invoice,
          userId: 'another-customer',
          orderId: null,
          status: 'ISSUED',
          currency: Currency.NGN,
          invoiceNumber: 'RIC-INV-1',
          clientEmail: 'customer@example.com',
          clientName: 'Customer',
        })),
        update: jest.fn(async ({ data }) => ({ ...invoice, ...data })),
      },
      user: { findUnique: jest.fn() },
      $transaction: jest.fn(async (callback) => callback(transaction)),
    };
    gateway = {
      verifyPaystackSignature: jest.fn().mockReturnValue(true),
      verify: jest.fn(),
      initialize: jest.fn(),
      listPublicProviders: jest.fn().mockResolvedValue([
        {
          provider: PaymentProvider.PAYSTACK,
          label: 'Paystack',
          isDefault: true,
        },
      ]),
      getDefaultProvider: jest.fn().mockResolvedValue(PaymentProvider.PAYSTACK),
    };
    emailService = {
      assertConfigured: jest.fn(),
      sendPaymentLinkEmail: jest.fn().mockResolvedValue(undefined),
    };
    service = new PaymentsService(
      prisma as unknown as PrismaService,
      gateway as unknown as PaymentGatewayClient,
      { get: jest.fn().mockReturnValue('http://localhost:3010') } as unknown as ConfigService,
      emailService as unknown as EmailService,
    );
  });

  it('settles a successful Paystack webhook only once', async () => {
    const body = {
      event: 'charge.success',
      data: { reference: payment.reference, id: 1001, channel: 'card' },
    };

    await service.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      JSON.stringify(body),
      'valid-signature',
    );
    await service.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      JSON.stringify(body),
      'valid-signature',
    );

    expect(paymentStatus).toBe(PaymentStatus.SUCCESS);
    expect(transaction.payment.updateMany).toHaveBeenCalledTimes(1);
    expect(transaction.invoice.update).toHaveBeenCalledTimes(1);
    expect(transaction.order.update).toHaveBeenCalledTimes(1);
  });

  it('rejects a Paystack webhook with an invalid signature', async () => {
    gateway.verifyPaystackSignature.mockReturnValue(false);
    const body = { event: 'charge.success', data: { reference: payment.reference } };

    await expect(
      service.handleWebhook(
        PaymentProvider.PAYSTACK,
        body,
        JSON.stringify(body),
        'invalid-signature',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.payment.findUnique).not.toHaveBeenCalled();
  });

  it('marks a failed Paystack payment once and does not overwrite a later success', async () => {
    const body = {
      event: 'charge.failed',
      data: { reference: payment.reference, gateway_response: 'Declined' },
    };

    await service.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      JSON.stringify(body),
      'valid-signature',
    );
    await service.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      JSON.stringify(body),
      'valid-signature',
    );
    paymentStatus = PaymentStatus.SUCCESS;
    await service.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      JSON.stringify(body),
      'valid-signature',
    );

    expect(paymentStatus).toBe(PaymentStatus.SUCCESS);
    expect(prisma.payment.updateMany).toHaveBeenCalledTimes(3);
  });

  it('does not let one customer initialize another customer’s invoice payment', async () => {
    await expect(
      service.initializePayment('customer-1', {
        invoiceId: 'invoice-1',
        provider: PaymentProvider.PAYSTACK,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(gateway.initialize).not.toHaveBeenCalled();
  });

  it('does not let a customer verify another customer’s payment reference', async () => {
    await expect(
      service.verifyUserPayment(payment.reference, 'another-customer'),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(gateway.verify).not.toHaveBeenCalled();
  });

  it('stores only a hash for a time-limited invoice payment link', async () => {
    const result = await service.createPaymentLink('invoice-1');
    const token = new URL(result.paymentUrl).pathname.split('/').pop();
    const updateData = prisma.invoice.update.mock.calls[0][0].data;

    expect(token).toMatch(/^[a-f0-9]{64}$/);
    expect(updateData.paymentTokenHash).toBe(
      createHash('sha256').update(token).digest('hex'),
    );
    expect(updateData.paymentTokenHash).not.toBe(token);
    expect(updateData.paymentTokenExpiresAt.getTime()).toBeGreaterThan(Date.now());
    expect(result.paymentUrl).toMatch(/^http:\/\/localhost:3010\/pay\/[a-f0-9]{64}$/);
    expect(result.emailSentTo).toBe('customer@example.com');
    expect(emailService.sendPaymentLinkEmail).toHaveBeenCalledWith(
      'customer@example.com',
      expect.objectContaining({
        customerName: 'Customer',
        invoiceNumber: 'RIC-INV-1',
        paymentUrl: result.paymentUrl,
        amountRemaining: 12500,
      }),
    );
  });

  it('does not create a payment link when email delivery is not configured', async () => {
    emailService.assertConfigured.mockImplementation(() => {
      throw new ServiceUnavailableException('Email delivery is not configured.');
    });

    await expect(
      service.createPaymentLink('invoice-1'),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(prisma.invoice.update).not.toHaveBeenCalled();
    expect(emailService.sendPaymentLinkEmail).not.toHaveBeenCalled();
  });

  it('initializes hosted Paystack checkout for a valid invoice link', async () => {
    const token = 'a'.repeat(64);
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const linkedInvoice = {
      id: 'invoice-1',
      invoiceNumber: 'RIC-INV-1',
      userId: 'owner-1',
      orderId: null,
      currency: Currency.NGN,
      amountDue: 12500,
      amountPaid: 0,
      status: 'ISSUED',
      clientEmail: 'customer@example.com',
      clientName: 'Customer',
      paymentTokenHash: tokenHash,
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
    };
    prisma.invoice.findUnique.mockResolvedValue(linkedInvoice);
    gateway.initialize.mockResolvedValue({
      authorizationUrl: 'https://checkout.paystack.com/example',
    });
    prisma.payment.create.mockResolvedValue({
      ...payment,
      authorizationUrl: 'https://checkout.paystack.com/example',
    });

    const result = await service.initializePublicPaymentLink(token);

    expect(gateway.initialize).toHaveBeenCalledWith(
      PaymentProvider.PAYSTACK,
      expect.objectContaining({
        callbackUrl: `http://localhost:3010/pay/${token}`,
      }),
    );
    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: undefined }),
      }),
    );
    expect(result.authorizationUrl).toBe(
      'https://checkout.paystack.com/example',
    );
  });

  it('offers monthly installments only for solution quote invoices', async () => {
    const token = 'b'.repeat(64);
    const linkedInvoice = {
      id: 'invoice-1',
      invoiceNumber: 'RIC-INV-1',
      quoteId: 'quote-1',
      currency: Currency.NGN,
      amountDue: 12000,
      amountPaid: 0,
      status: 'ISSUED',
      lineItems: [],
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: null,
      installmentStartedAt: null,
    };
    prisma.invoice.findUnique.mockResolvedValue(linkedInvoice);

    const result = await service.getPublicPaymentLink(token);

    expect(result.installmentPlans).toEqual([
      { months: 1, minimumPayment: 12000, nextPaymentDueAt: null },
      { months: 3, minimumPayment: 4000, nextPaymentDueAt: null },
      { months: 6, minimumPayment: 2000, nextPaymentDueAt: null },
      { months: 12, minimumPayment: 1000, nextPaymentDueAt: null },
    ]);
  });

  it('reduces the next minimum when the customer pays ahead', async () => {
    const token = 'f'.repeat(64);
    prisma.invoice.findUnique.mockResolvedValue({
      id: 'invoice-1',
      invoiceNumber: 'RIC-INV-1',
      quoteId: 'quote-1',
      currency: Currency.NGN,
      amountDue: 12000,
      amountPaid: 5000,
      status: 'PARTIALLY_PAID',
      lineItems: [],
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: 3,
      installmentStartedAt: new Date('2026-01-15T00:00:00.000Z'),
    });

    const result = await service.getPublicPaymentLink(token);

    expect(
      result.installmentPlans.find((plan) => plan.months === 3)
        ?.minimumPayment,
    ).toBe(3000);
    expect(
      result.installmentPlans.find((plan) => plan.months === 3)
        ?.nextPaymentDueAt,
    ).toEqual(new Date('2026-02-15T00:00:00.000Z'));
  });

  it('allows an installment customer to pay above the scheduled minimum', async () => {
    const token = 'c'.repeat(64);
    const linkedInvoice = {
      id: 'invoice-1',
      invoiceNumber: 'RIC-INV-1',
      quoteId: 'quote-1',
      userId: 'owner-1',
      orderId: null,
      currency: Currency.NGN,
      amountDue: 12000,
      amountPaid: 0,
      status: 'ISSUED',
      clientEmail: 'customer@example.com',
      clientName: 'Customer',
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: null,
      installmentStartedAt: null,
    };
    prisma.invoice.findUnique.mockResolvedValue(linkedInvoice);
    gateway.initialize.mockResolvedValue({
      authorizationUrl: 'https://checkout.paystack.com/example',
    });
    prisma.payment.create.mockResolvedValue({
      ...payment,
      amount: 5000,
      authorizationUrl: 'https://checkout.paystack.com/example',
    });

    await service.initializePublicPaymentLink(token, 3, 5000);

    expect(prisma.invoice.update).toHaveBeenCalledWith({
      where: { id: 'invoice-1' },
      data: { installmentMonths: 3, installmentStartedAt: null },
    });
    expect(gateway.initialize).toHaveBeenCalledWith(
      PaymentProvider.PAYSTACK,
      expect.objectContaining({ amount: 5000 }),
    );
    expect(prisma.payment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ amount: 5000 }),
      }),
    );
  });

  it('rejects installment payments below the scheduled minimum', async () => {
    const token = 'd'.repeat(64);
    prisma.invoice.findUnique.mockResolvedValue({
      id: 'invoice-1',
      quoteId: 'quote-1',
      amountDue: 12000,
      amountPaid: 0,
      status: 'ISSUED',
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: null,
      installmentStartedAt: null,
    });

    await expect(
      service.initializePublicPaymentLink(token, 3, 3999),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(gateway.initialize).not.toHaveBeenCalled();
    expect(prisma.invoice.update).not.toHaveBeenCalled();
  });

  it('does not allow installment plans for non-quote invoices', async () => {
    const token = 'e'.repeat(64);
    prisma.invoice.findUnique.mockResolvedValue({
      id: 'invoice-1',
      quoteId: null,
      amountDue: 12000,
      amountPaid: 0,
      status: 'ISSUED',
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: null,
      installmentStartedAt: null,
    });

    await expect(
      service.initializePublicPaymentLink(token, 3, 4000),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(gateway.initialize).not.toHaveBeenCalled();
  });

  it('locks the selected plan once a payment attempt has started', async () => {
    const token = '7'.repeat(64);
    prisma.payment.count.mockResolvedValue(1);
    prisma.invoice.findUnique.mockResolvedValue({
      id: 'invoice-1',
      quoteId: 'quote-1',
      amountDue: 12000,
      amountPaid: 0,
      status: 'ISSUED',
      paymentTokenHash: createHash('sha256').update(token).digest('hex'),
      paymentTokenExpiresAt: new Date(Date.now() + 60_000),
      installmentMonths: 3,
      installmentStartedAt: null,
    });

    await expect(
      service.initializePublicPaymentLink(token, 6, 2000),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(gateway.initialize).not.toHaveBeenCalled();
  });

  it('marks a failed provider verification as failed without claiming payment', async () => {
    gateway.verify.mockResolvedValue({ success: false, raw: { status: 'failed' } });

    await expect(
      service.verifyGatewayPayment(payment.reference),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.payment.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: PaymentStatus.FAILED }),
      }),
    );
  });

  it('refunds a succeeded payment and resets invoice/order ledger', async () => {
    prisma.payment.findUnique.mockResolvedValue({
      ...payment,
      status: PaymentStatus.SUCCESS,
    });
    transaction.payment.findUniqueOrThrow.mockResolvedValue({
      ...payment,
      status: PaymentStatus.SUCCESS,
      metadata: {},
    });
    transaction.invoice.findUnique.mockResolvedValue({
      ...invoice,
      amountPaid: 12500,
    });

    const refunded = await service.refundPayment(payment.id, 'admin-1', {
      reason: 'Duplicate payment',
    });

    expect(refunded.status).toBe(PaymentStatus.REFUNDED);
    expect(transaction.invoice.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ amountPaid: 0 }),
      }),
    );
    expect(transaction.order.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ paymentStatus: PaymentStatus.REFUNDED }),
      }),
    );
  });
});
