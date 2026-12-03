import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';
import {
  Currency,
  PaymentProvider,
} from '../../../../generated/prisma/client';
import {
  GatewayInitInput,
  GatewayInitResult,
  GatewayVerifyResult,
} from './payment-gateway.interface';

@Injectable()
export class PaymentGatewayClient {
  constructor(private readonly configService: ConfigService) {}

  async initialize(
    provider: PaymentProvider,
    input: GatewayInitInput,
  ): Promise<GatewayInitResult> {
    switch (provider) {
      case PaymentProvider.MANUAL:
        return { authorizationUrl: undefined };
      case PaymentProvider.PAYSTACK:
        return this.initPaystack(input);
      case PaymentProvider.FLUTTERWAVE:
        return this.initFlutterwave(input);
      case PaymentProvider.OPAY:
        return this.initOpay(input);
      default:
        throw new BadRequestException(`Unsupported payment provider: ${provider}`);
    }
  }

  async verify(
    provider: PaymentProvider,
    reference: string,
  ): Promise<GatewayVerifyResult> {
    switch (provider) {
      case PaymentProvider.PAYSTACK:
        return this.verifyPaystack(reference);
      case PaymentProvider.FLUTTERWAVE:
        return this.verifyFlutterwave(reference);
      case PaymentProvider.OPAY:
        return this.verifyOpay(reference);
      case PaymentProvider.MANUAL:
        throw new BadRequestException(
          'Manual payments must be verified by an administrator.',
        );
      default:
        throw new BadRequestException(`Unsupported payment provider: ${provider}`);
    }
  }

  verifyPaystackSignature(rawBody: string, signature?: string): boolean {
    const secret = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secret || !signature) return false;
    const hash = createHmac('sha512', secret).update(rawBody).digest('hex');
    return hash === signature;
  }

  verifyFlutterwaveSignature(verifHash?: string): boolean {
    const secret = this.configService.get<string>('FLUTTERWAVE_WEBHOOK_HASH');
    return Boolean(secret && verifHash && secret === verifHash);
  }

  verifyOpaySignature(rawBody: string, signature?: string): boolean {
    const secret = this.configService.get<string>('OPAY_SECRET_KEY');
    if (!secret || !signature) return false;
    const hash = createHmac('sha512', secret).update(rawBody).digest('hex');
    return hash === signature;
  }

  private async initPaystack(input: GatewayInitInput): Promise<GatewayInitResult> {
    const secret = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'PAYSTACK_SECRET_KEY is not configured in environment.',
      );
    }

    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: input.email,
        amount: input.amount * 100, // kobo/cents
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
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

  private async verifyPaystack(reference: string): Promise<GatewayVerifyResult> {
    const secret = this.configService.get<string>('PAYSTACK_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'PAYSTACK_SECRET_KEY is not configured in environment.',
      );
    }

    const res = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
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
  ): Promise<GatewayInitResult> {
    const secret = this.configService.get<string>('FLUTTERWAVE_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'FLUTTERWAVE_SECRET_KEY is not configured in environment.',
      );
    }

    const res = await fetch('https://api.flutterwave.com/v3/payments', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${secret}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tx_ref: input.reference,
        amount: input.amount,
        currency: input.currency,
        redirect_url:
          input.callbackUrl ??
          this.configService.get<string>('APP_URL') ??
          'https://roarinsightcorp.vercel.app',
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
  ): Promise<GatewayVerifyResult> {
    const secret = this.configService.get<string>('FLUTTERWAVE_SECRET_KEY');
    if (!secret) {
      throw new ServiceUnavailableException(
        'FLUTTERWAVE_SECRET_KEY is not configured in environment.',
      );
    }

    const res = await fetch(
      `https://api.flutterwave.com/v3/transactions/verify_by_reference?tx_ref=${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secret}` },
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

  private async initOpay(input: GatewayInitInput): Promise<GatewayInitResult> {
    const publicKey = this.configService.get<string>('OPAY_PUBLIC_KEY');
    const merchantId = this.configService.get<string>('OPAY_MERCHANT_ID');
    const baseUrl =
      this.configService.get<string>('OPAY_BASE_URL') ??
      'https://liveapi.opaycheckout.com';

    if (!publicKey || !merchantId) {
      throw new ServiceUnavailableException(
        'OPAY_PUBLIC_KEY and OPAY_MERCHANT_ID must be configured in environment.',
      );
    }

    const res = await fetch(`${baseUrl}/api/v1/international/cashier/create`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${publicKey}`,
        MerchantId: merchantId,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        country: input.currency === Currency.NGN ? 'NG' : 'US',
        reference: input.reference,
        amount: {
          total: input.amount * 100,
          currency: input.currency,
        },
        returnUrl:
          input.callbackUrl ??
          this.configService.get<string>('APP_URL') ??
          'https://roarinsightcorp.vercel.app',
        callbackUrl: `${this.configService.get<string>('APP_URL') ?? 'http://localhost:3000'}/api/v1/commerce/webhooks/opay`,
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

  private async verifyOpay(reference: string): Promise<GatewayVerifyResult> {
    const secretKey = this.configService.get<string>('OPAY_SECRET_KEY');
    const merchantId = this.configService.get<string>('OPAY_MERCHANT_ID');
    const baseUrl =
      this.configService.get<string>('OPAY_BASE_URL') ??
      'https://liveapi.opaycheckout.com';

    if (!secretKey || !merchantId) {
      throw new ServiceUnavailableException(
        'OPAY_SECRET_KEY and OPAY_MERCHANT_ID must be configured in environment.',
      );
    }

    const payload = JSON.stringify({
      country: 'NG',
      reference,
    });
    const signature = createHmac('sha512', secretKey)
      .update(payload)
      .digest('hex');

    const res = await fetch(`${baseUrl}/api/v1/international/cashier/status`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${signature}`,
        MerchantId: merchantId,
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
}
