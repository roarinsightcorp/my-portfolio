import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac, timingSafeEqual } from 'crypto';
import {
  Currency,
  PaymentProvider,
} from '../../../../generated/prisma/client';
import {
  GatewayInitInput,
  GatewayInitResult,
  GatewayVerifyResult,
} from './payment-gateway.interface';
import {
  LoadedPaymentProvider,
  PaymentProviderSettingsService,
} from './payment-provider-settings.service';

@Injectable()
export class PaymentGatewayClient {
  constructor(
    private readonly configService: ConfigService,
    private readonly providerSettings: PaymentProviderSettingsService,
  ) {}

  listPublicProviders(currency: Currency) {
    return this.providerSettings.listPublicProviders(currency);
  }

  getDefaultProvider(currency: Currency) {
    return this.providerSettings.getDefaultProvider(currency);
  }

  async initialize(
    provider: PaymentProvider,
    input: GatewayInitInput,
  ): Promise<GatewayInitResult> {
    if (provider === PaymentProvider.MANUAL) {
      return { authorizationUrl: undefined };
    }

    const config = await this.providerSettings.getProvider(provider);
    switch (provider) {
      case PaymentProvider.PAYSTACK:
        return this.initPaystack(input, config);
      case PaymentProvider.FLUTTERWAVE:
        return this.initFlutterwave(input, config);
      case PaymentProvider.OPAY:
        return this.initOpay(input, config);
      case PaymentProvider.PAYPAL:
        return this.initPaypal(input, config);
      default:
        throw new BadRequestException(`Unsupported payment provider: ${provider}`);
    }
  }

  async verify(
    provider: PaymentProvider,
    reference: string,
    providerTransactionId?: string | null,
  ): Promise<GatewayVerifyResult> {
    if (provider === PaymentProvider.MANUAL) {
      throw new BadRequestException(
        'Manual payments must be verified by an administrator.',
      );
    }

    const config = await this.providerSettings.getProvider(provider, false);
    switch (provider) {
      case PaymentProvider.PAYSTACK:
        return this.verifyPaystack(reference, config);
      case PaymentProvider.FLUTTERWAVE:
        return this.verifyFlutterwave(reference, config);
      case PaymentProvider.OPAY:
        return this.verifyOpay(reference, config);
      case PaymentProvider.PAYPAL:
        return this.verifyPaypal(reference, providerTransactionId, config);
      default:
        throw new BadRequestException(`Unsupported payment provider: ${provider}`);
    }
  }

  async verifyPaystackSignature(rawBody: string, signature?: string) {
    const secret = (await this.providerSettings.getProvider(PaymentProvider.PAYSTACK, false))
      .credentials.secretKey;
    return this.verifyHmacSignature(rawBody, signature, secret, 'sha512');
  }

  async verifyFlutterwaveSignature(verifHash?: string) {
    const expected = (
      await this.providerSettings.getProvider(PaymentProvider.FLUTTERWAVE, false)
    ).credentials.webhookHash;
    return this.secureStringEqual(expected, verifHash);
  }

  async verifyOpaySignature(rawBody: string, signature?: string) {
    const secret = (await this.providerSettings.getProvider(PaymentProvider.OPAY, false))
      .credentials.secretKey;
    return this.verifyHmacSignature(rawBody, signature, secret, 'sha512');
  }

  private async initPaystack(
    input: GatewayInitInput,
    config: LoadedPaymentProvider,
  ): Promise<GatewayInitResult> {
    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.credentials.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: input.email,
        amount: input.amount * 100,
        currency: input.currency,
        reference: input.reference,
        callback_url: this.callbackUrl(input),
        metadata: input.metadata,
      }),
    });

    const json = (await res.json()) as {
      status?: boolean;
      message?: string;
      data?: { authorization_url?: string; access_code?: string };
    };

    if (!res.ok || !json.status) {
      throw new BadRequestException(
        json.message ?? 'Paystack initialization failed.',
      );
    }

    return {
      authorizationUrl: json.data?.authorization_url,
      providerTransactionId: json.data?.access_code,
      raw: json,
    };
  }

  private async verifyPaystack(
    reference: string,
    config: LoadedPaymentProvider,
  ): Promise<GatewayVerifyResult> {
    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${config.credentials.secretKey}` },
      },
    );
    const json = (await res.json()) as {
      status?: boolean;
      data?: { status?: string; id?: number; channel?: string };
    };

    return {
      success: Boolean(res.ok && json.status && json.data?.status === 'success'),
      providerTransactionId: json.data?.id ? String(json.data.id) : undefined,
      paymentMethod: json.data?.channel,
      raw: json,
    };
  }

  private async initFlutterwave(
    input: GatewayInitInput,
    config: LoadedPaymentProvider,
  ): Promise<GatewayInitResult> {
    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.credentials.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tx_ref: input.reference,
        amount: input.amount,
        currency: input.currency,
        redirect_url: this.callbackUrl(input),
        customer: {
          email: input.email,
          name: input.customerName,
        },
        meta: input.metadata,
      }),
    });

    const json = (await res.json()) as {
      status?: string;
      message?: string;
      data?: { link?: string };
    };
    if (!res.ok || json.status !== 'success') {
      throw new BadRequestException(
        json.message ?? 'Flutterwave initialization failed.',
      );
    }

    return {
      authorizationUrl: json.data?.link,
      raw: json,
    };
  }

  private async verifyFlutterwave(
    reference: string,
    config: LoadedPaymentProvider,
  ): Promise<GatewayVerifyResult> {
    const res = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${config.credentials.secretKey}` },
      },
    );
    const json = (await res.json()) as {
      status?: string;
      data?: { status?: string; id?: number; payment_type?: string };
    };

    return {
      success: Boolean(
        res.ok && json.status === 'success' && json.data?.status === 'successful',
      ),
      providerTransactionId: json.data?.id ? String(json.data.id) : undefined,
      paymentMethod: json.data?.payment_type,
      raw: json,
    };
  }

  private async initOpay(
    input: GatewayInitInput,
    config: LoadedPaymentProvider,
  ): Promise<GatewayInitResult> {
    const baseUrl =
      config.configuration.baseUrl || 'https://liveapi.opaycheckout.com';
    const appUrl =
      this.configService.get<string>('APP_URL') ??
      'http://localhost:3000';

    const res = await fetch(`${baseUrl}/api/v1/international/cashier/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.credentials.publicKey}`,
        MerchantId: config.credentials.merchantId,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        country: input.currency === Currency.NGN ? 'NG' : 'US',
        reference: input.reference,
        amount: {
          total: input.amount * 100,
          currency: input.currency,
        },
        returnUrl: this.callbackUrl(input),
        callbackUrl: `${appUrl}/api/v1/commerce/webhooks/opay`,
        userInfo: {
          userEmail: input.email,
          userName: input.customerName,
        },
        product: {
          name: 'RoarInsightCorp Payment',
          description: `Reference ${input.reference}`,
        },
      }),
    });

    const json = (await res.json()) as {
      code?: string;
      message?: string;
      data?: { cashierUrl?: string; orderNo?: string };
    };

    if (!res.ok || json.code !== '00000') {
      throw new BadRequestException(json.message ?? 'OPay initialization failed.');
    }

    return {
      authorizationUrl: json.data?.cashierUrl,
      providerTransactionId: json.data?.orderNo,
      raw: json,
    };
  }

  private async verifyOpay(
    reference: string,
    config: LoadedPaymentProvider,
  ): Promise<GatewayVerifyResult> {
    const baseUrl =
      config.configuration.baseUrl || 'https://liveapi.opaycheckout.com';
    const payload = JSON.stringify({
      country: 'NG',
      reference,
    });
    const signature = createHmac('sha512', config.credentials.secretKey)
      .update(payload)
      .digest('hex');

    const res = await fetch(`${baseUrl}/api/v1/international/cashier/status`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signature}`,
        MerchantId: config.credentials.merchantId,
        'Content-Type': 'application/json',
      },
      body: payload,
    });

    const json = (await res.json()) as {
      code?: string;
      data?: { status?: string; orderNo?: string; payMethod?: string };
    };

    return {
      success: Boolean(
        res.ok && json.code === '00000' && json.data?.status === 'SUCCESS',
      ),
      providerTransactionId: json.data?.orderNo,
      paymentMethod: json.data?.payMethod,
      raw: json,
    };
  }

  private async initPaypal(
    input: GatewayInitInput,
    config: LoadedPaymentProvider,
  ): Promise<GatewayInitResult> {
    if (input.currency !== Currency.USD) {
      throw new BadRequestException('PayPal checkout is only available for USD invoices.');
    }
    const accessToken = await this.paypalAccessToken(config);
    const apiUrl = this.paypalApiUrl(config);
    const res = await fetch(`${apiUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'PayPal-Request-Id': input.reference,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            reference_id: input.reference,
            custom_id: input.reference,
            amount: {
              currency_code: input.currency,
              value: input.amount.toFixed(2),
            },
          },
        ],
        application_context: {
          return_url: this.callbackUrl(input),
          cancel_url: this.callbackUrl(input),
          user_action: 'PAY_NOW',
        },
      }),
    });
    const json = (await res.json()) as {
      id?: string;
      message?: string;
      links?: { rel?: string; href?: string }[];
    };
    const approvalUrl = json.links?.find((link) => link.rel === 'approve')?.href;
    if (!res.ok || !json.id || !approvalUrl) {
      throw new BadRequestException(json.message ?? 'PayPal checkout could not be initialized.');
    }
    return {
      authorizationUrl: approvalUrl,
      providerTransactionId: json.id,
      raw: json,
    };
  }

  private async verifyPaypal(
    reference: string,
    orderId: string | null | undefined,
    config: LoadedPaymentProvider,
  ): Promise<GatewayVerifyResult> {
    if (!orderId) {
      throw new ServiceUnavailableException('The PayPal order reference is missing.');
    }
    const accessToken = await this.paypalAccessToken(config);
    const res = await fetch(
      `${this.paypalApiUrl(config)}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
          'PayPal-Request-Id': reference,
        },
        body: '{}',
      },
    );
    const json = (await res.json()) as {
      id?: string;
      status?: string;
      message?: string;
      purchase_units?: {
        custom_id?: string;
        payments?: {
          captures?: { id?: string; status?: string; payment_source?: { paypal?: unknown } }[];
        };
      }[];
    };
    const purchaseUnit = json.purchase_units?.[0];
    const capture = purchaseUnit?.payments?.captures?.[0];
    return {
      success: Boolean(
        res.ok &&
          purchaseUnit?.custom_id === reference &&
          json.status === 'COMPLETED' &&
          capture?.status === 'COMPLETED',
      ),
      providerTransactionId: capture?.id ?? json.id,
      paymentMethod: 'PAYPAL',
      raw: json,
    };
  }

  async verifyPaypalWebhookSignature(
    headers: Record<string, string | string[] | undefined>,
    webhookEvent: Record<string, unknown>,
  ): Promise<boolean> {
    const config = await this.providerSettings.getProvider(
      PaymentProvider.PAYPAL,
      false,
    );
    const webhookId =
      config.configuration.webhookId ||
      this.configService.get<string>('PAYPAL_WEBHOOK_ID') ||
      '';
    const header = (name: string) => {
      const value = headers[name] ?? headers[name.toLowerCase()];
      return Array.isArray(value) ? value[0] : value;
    };
    const transmissionId = header('paypal-transmission-id');
    const transmissionTime = header('paypal-transmission-time');
    const certUrl = header('paypal-cert-url');
    const authAlgo = header('paypal-auth-algo');
    const transmissionSig = header('paypal-transmission-sig');
    if (
      !webhookId ||
      !transmissionId ||
      !transmissionTime ||
      !certUrl ||
      !authAlgo ||
      !transmissionSig
    ) {
      return false;
    }

    const accessToken = await this.paypalAccessToken(config);
    const res = await fetch(
      `${this.paypalApiUrl(config)}/v1/notifications/verify-webhook-signature`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          auth_algo: authAlgo,
          cert_url: certUrl,
          transmission_id: transmissionId,
          transmission_sig: transmissionSig,
          transmission_time: transmissionTime,
          webhook_id: webhookId,
          webhook_event: webhookEvent,
        }),
      },
    );
    if (!res.ok) return false;
    const json = (await res.json()) as { verification_status?: string };
    return json.verification_status === 'SUCCESS';
  }

  async executeGatewayRefund(input: {
    provider: PaymentProvider;
    reference: string;
    providerTransactionId?: string | null;
    amount: number;
    currency: Currency;
    reason?: string;
  }) {
    if (input.provider === PaymentProvider.MANUAL) {
      return { refunded: true, providerRefundId: undefined };
    }
    const config = await this.providerSettings.getProvider(input.provider, false);
    if (input.provider === PaymentProvider.PAYSTACK) {
      const res = await fetch('https://api.paystack.co/refund', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.credentials.secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          transaction: input.providerTransactionId || input.reference,
          amount: input.amount * 100,
          currency: input.currency,
          merchant_note: input.reason || 'Admin initiated refund',
        }),
      });
      const json = (await res.json()) as { status?: boolean; message?: string; data?: { id?: number | string } };
      if (!res.ok || !json.status) {
        throw new BadRequestException(json.message ?? 'Paystack refund failed.');
      }
      return {
        refunded: true,
        providerRefundId: json.data?.id ? String(json.data.id) : undefined,
      };
    }

    if (input.provider === PaymentProvider.PAYPAL) {
      if (!input.providerTransactionId) {
        throw new BadRequestException('PayPal capture ID is missing for this payment.');
      }
      const accessToken = await this.paypalAccessToken(config);
      const res = await fetch(
        `${this.paypalApiUrl(config)}/v2/payments/captures/${encodeURIComponent(input.providerTransactionId)}/refund`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            amount: {
              value: input.amount.toFixed(2),
              currency_code: input.currency,
            },
            note_to_payer: input.reason || 'RoarInsight refund',
          }),
        },
      );
      const json = (await res.json()) as { id?: string; status?: string; message?: string };
      if (!res.ok || !['COMPLETED', 'PENDING'].includes(json.status ?? '')) {
        throw new BadRequestException(json.message ?? 'PayPal refund failed.');
      }
      return { refunded: true, providerRefundId: json.id };
    }

    throw new BadRequestException(
      `Direct API refunds are not automated for ${input.provider}; process in the provider dashboard and record a manual refund.`,
    );
  }

  private async paypalAccessToken(config: LoadedPaymentProvider) {
    const credentials = config.credentials;
    const authorization = Buffer.from(
      `${credentials.clientId}:${credentials.clientSecret}`,
    ).toString('base64');
    const res = await fetch(`${this.paypalApiUrl(config)}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authorization}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'grant_type=client_credentials',
    });
    const json = (await res.json()) as {
      access_token?: string;
      error_description?: string;
    };
    if (!res.ok || !json.access_token) {
      throw new ServiceUnavailableException(
        json.error_description ?? 'PayPal authentication failed.',
      );
    }
    return json.access_token;
  }

  private paypalApiUrl(config: LoadedPaymentProvider) {
    return config.configuration.mode === 'sandbox'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com';
  }

  private callbackUrl(input: GatewayInitInput) {
    const fallback =
      this.configService.get<string>('FRONTEND_URL') ??
      'http://localhost:3002/checkout/return';
    const url = new URL(input.callbackUrl ?? fallback);
    url.searchParams.set('reference', input.reference);
    return url.toString();
  }

  private verifyHmacSignature(
    rawBody: string,
    signature: string | undefined,
    secret: string | undefined,
    algorithm: 'sha512',
  ) {
    if (!secret || !signature) return false;
    const expected = createHmac(algorithm, secret).update(rawBody).digest('hex');
    return this.secureStringEqual(expected, signature);
  }

  private secureStringEqual(expected?: string, actual?: string) {
    if (!expected || !actual) return false;
    const expectedBuffer = Buffer.from(expected);
    const actualBuffer = Buffer.from(actual);
    return (
      expectedBuffer.length === actualBuffer.length &&
      timingSafeEqual(expectedBuffer, actualBuffer)
    );
  }
}
