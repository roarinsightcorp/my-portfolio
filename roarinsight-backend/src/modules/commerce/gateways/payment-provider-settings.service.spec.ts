import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PaymentProvider } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';
import { PaymentProviderSettingsService } from './payment-provider-settings.service';

describe('PaymentProviderSettingsService', () => {
  const encryptionKey = Buffer.alloc(32, 7).toString('base64');
  let storedSetting: Record<string, unknown> | null;
  let service: PaymentProviderSettingsService;
  let prisma: {
    paymentProviderSetting: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      updateMany: jest.Mock;
      upsert: jest.Mock;
    };
    $transaction: jest.Mock;
  };

  beforeEach(() => {
    storedSetting = null;
    prisma = {
      paymentProviderSetting: {
        findMany: jest.fn(async () => storedSetting ? [storedSetting] : []),
        findUnique: jest.fn(async () => storedSetting),
        updateMany: jest.fn(),
        upsert: jest.fn(async (args: { create: Record<string, unknown>; update: Record<string, unknown> }) => {
          storedSetting = { ...(storedSetting ?? args.create), ...args.update };
          return storedSetting;
        }),
      },
      $transaction: jest.fn(async (callback) => callback(prisma)),
    };
    const configService = {
      get: jest.fn((key: string) =>
        key === 'PAYMENT_CONFIG_ENCRYPTION_KEY' ? encryptionKey : undefined,
      ),
    };
    service = new PaymentProviderSettingsService(
      prisma as unknown as PrismaService,
      configService as unknown as ConfigService,
    );
  });

  it('encrypts credentials at rest and does not return their values', async () => {
    const secretKey = 'sk_test_private_example';
    const settings = await service.save({
      provider: PaymentProvider.PAYSTACK,
      enabled: true,
      isDefault: true,
      credentials: { secretKey },
    });

    expect(storedSetting?.encryptedCredentials).toEqual(expect.any(String));
    expect(storedSetting?.encryptedCredentials).not.toContain(secretKey);
    expect(JSON.stringify(settings)).not.toContain(secretKey);
    expect(settings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          provider: PaymentProvider.PAYSTACK,
          enabled: true,
          isDefault: true,
          configured: true,
          credentials: [
            expect.objectContaining({ key: 'secretKey', configured: true }),
          ],
        }),
      ]),
    );
  });

  it('requires provider credentials before enabling the gateway', async () => {
    await expect(
      service.save({
        provider: PaymentProvider.PAYPAL,
        enabled: true,
        isDefault: false,
        credentials: {},
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.paymentProviderSetting.upsert).not.toHaveBeenCalled();
  });
});
