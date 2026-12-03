import { Currency } from '../../../../generated/prisma/client';

export interface GatewayInitInput {
  reference: string;
  amount: number;
  currency: Currency;
  email: string;
  customerName: string;
  callbackUrl?: string;
  metadata?: Record<string, unknown>;
}

export interface GatewayInitResult {
  authorizationUrl?: string;
  providerTransactionId?: string;
  raw?: unknown;
}

export interface GatewayVerifyResult {
  success: boolean;
  providerTransactionId?: string;
  paymentMethod?: string;
  raw?: unknown;
}
