import { ConfigService } from '@nestjs/config';
import { ServiceUnavailableException } from '@nestjs/common';
import { EmailService } from './email.service';

describe('EmailService', () => {
  const configuredValues: Record<string, string> = {
    RESEND_API_KEY: 'test-api-key',
    EMAIL_FROM: 'RoarInsight <no-reply@example.com>',
    'app.frontendUrl': 'http://localhost:3000',
  };

  function createService(values: Record<string, string>) {
    const configService = {
      get: (key: string) => values[key],
      getOrThrow: (key: string) => {
        const value = values[key];
        if (!value) throw new Error(`Missing config: ${key}`);
        return value;
      },
    } as unknown as ConfigService;
    return new EmailService(configService);
  }

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects auth email requests when delivery is not configured', () => {
    const service = createService({});
    const fetch = jest.spyOn(globalThis, 'fetch');

    expect(() => service.assertConfigured()).toThrow(
      ServiceUnavailableException,
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends verification links through Resend', async () => {
    const service = createService(configuredValues);
    const originalFetch = globalThis.fetch;
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (input, init) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      requests.push({ url, init });
      return Promise.resolve(new Response(null, { status: 200 }));
    };

    try {
      await service.sendVerificationEmail('ada@example.com', 'safe-token');
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(requests).toHaveLength(1);
    expect(requests[0].url).toBe('https://api.resend.com/emails');
    expect(requests[0].init?.headers).toMatchObject({
      Authorization: 'Bearer test-api-key',
    });
    expect(requests[0].init?.body).toContain('"to":["ada@example.com"]');
    expect(requests[0].init?.body).toContain(
      'http://localhost:3000/verify-email?token=safe-token',
    );
  });

  it('emails the invoice payment link to the customer as a clickable secure link', async () => {
    const service = createService(configuredValues);
    const originalFetch = globalThis.fetch;
    const requests: Array<{ url: string; init?: RequestInit }> = [];
    globalThis.fetch = (input, init) => {
      const url =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.href
            : input.url;
      requests.push({ url, init });
      return Promise.resolve(new Response(null, { status: 200 }));
    };

    try {
      await service.sendPaymentLinkEmail('customer@example.com', {
        customerName: '<Customer>',
        invoiceNumber: 'RIC-INV-1',
        currency: 'NGN',
        amountRemaining: 12500,
        paymentUrl: 'https://roarinsightcorp.vercel.app/pay/secure-token',
        expiresAt: new Date('2026-12-30T00:00:00.000Z'),
      });
    } finally {
      globalThis.fetch = originalFetch;
    }

    expect(requests).toHaveLength(1);
    const payload = JSON.parse(String(requests[0].init?.body)) as {
      to: string[];
      subject: string;
      html: string;
    };
    expect(payload.to).toEqual(['customer@example.com']);
    expect(payload.subject).toBe('Payment link for invoice RIC-INV-1');
    expect(payload.html).toContain('href="https://roarinsightcorp.vercel.app/pay/secure-token"');
    expect(payload.html).toContain('&lt;Customer&gt;');
    expect(payload.html).toContain('NGN');
  });
});
