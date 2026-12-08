import { ConfigService } from '@nestjs/config';
import { Currency, PaymentProvider } from '../../../../generated/prisma/client';
import { PaymentGatewayClient } from './payment-gateway.client';
import { PaymentProviderSettingsService } from './payment-provider-settings.service';

describe('PaymentGatewayClient PayPal adapter', () => {
  const providerConfig = {
    provider: PaymentProvider.PAYPAL,
    enabled: true,
    isDefault: true,
    configured: true,
    credentials: { clientId: 'paypal-client', clientSecret: 'paypal-secret' },
    configuration: { mode: 'sandbox' },
  };
  let fetchMock: jest.SpyInstance;
  let client: PaymentGatewayClient;
  let settings: { getProvider: jest.Mock };

  function response(payload: unknown): Response {
    return {
      ok: true,
      json: async () => payload,
    } as Response;
  }

  beforeEach(() => {
    settings = { getProvider: jest.fn().mockResolvedValue(providerConfig) };
    client = new PaymentGatewayClient(
      { get: jest.fn().mockReturnValue('http://localhost:3002') } as unknown as ConfigService,
      settings as unknown as PaymentProviderSettingsService,
    );
    fetchMock = jest.spyOn(global, 'fetch');
  });

  afterEach(() => {
    fetchMock.mockRestore();
  });

  it('creates a PayPal order with a verified RoarInsight reference and return URL', async () => {
    fetchMock
      .mockResolvedValueOnce(response({ access_token: 'access-token' }))
      .mockResolvedValueOnce(response({
        id: 'paypal-order-1',
        links: [{ rel: 'approve', href: 'https://paypal.example/approve' }],
      }));

    const result = await client.initialize(PaymentProvider.PAYPAL, {
      reference: 'RIC-PAY-123',
      amount: 125,
      currency: Currency.USD,
      email: 'customer@example.com',
      customerName: 'Customer',
      callbackUrl: 'https://roarinsight.example/pay/secure-token',
    });

    expect(result).toEqual(
      expect.objectContaining({
        authorizationUrl: 'https://paypal.example/approve',
        providerTransactionId: 'paypal-order-1',
      }),
    );
    const orderRequest = fetchMock.mock.calls[1][1] as RequestInit;
    const body = JSON.parse(String(orderRequest.body));
    expect(body.purchase_units[0]).toEqual(
      expect.objectContaining({
        reference_id: 'RIC-PAY-123',
        custom_id: 'RIC-PAY-123',
        amount: { currency_code: 'USD', value: '125.00' },
      }),
    );
    expect(body.application_context.return_url).toContain(
      'reference=RIC-PAY-123',
    );
  });

  it('only confirms captured PayPal orders tied to the payment reference', async () => {
    fetchMock
      .mockResolvedValueOnce(response({ access_token: 'access-token' }))
      .mockResolvedValueOnce(response({
        status: 'COMPLETED',
        purchase_units: [
          {
            custom_id: 'another-payment',
            payments: { captures: [{ status: 'COMPLETED' }] },
          },
        ],
      }));

    const result = await client.verify(
      PaymentProvider.PAYPAL,
      'RIC-PAY-123',
      'paypal-order-1',
    );

    expect(result.success).toBe(false);
  });
});
