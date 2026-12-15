import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import { Currency, PaymentProvider } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../database/prisma.service';

type ProviderConfiguration = Record<string, string>;

export type LoadedPaymentProvider = {
  provider: PaymentProvider;
  enabled: boolean;
  isDefault: boolean;
  configured: boolean;
  credentials: ProviderConfiguration;
  configuration: ProviderConfiguration;
};

const PROVIDER_DEFINITIONS: {
  provider: PaymentProvider;
  label: string;
  requiredCredentials: string[];
  credentialFields: { key: string; label: string }[];
  configurationFields: string[];
}[] = [
  {
    provider: PaymentProvider.PAYSTACK,
    label: 'Paystack',
    requiredCredentials: ['secretKey'],
    credentialFields: [{ key: 'secretKey', label: 'Secret API key' }],
    configurationFields: [],
  },
  {
    provider: PaymentProvider.FLUTTERWAVE,
    label: 'Flutterwave',
    requiredCredentials: ['secretKey', 'webhookHash'],
    credentialFields: [
      { key: 'secretKey', label: 'Secret API key' },
      { key: 'webhookHash', label: 'Webhook hash' },
    ],
    configurationFields: [],
  },
  {
    provider: PaymentProvider.OPAY,
    label: 'OPay',
    requiredCredentials: ['publicKey', 'secretKey', 'merchantId'],
    credentialFields: [
      { key: 'publicKey', label: 'Public API key' },
      { key: 'secretKey', label: 'Secret API key' },
      { key: 'merchantId', label: 'Merchant ID' },
    ],
    configurationFields: ['baseUrl'],
  },
  {
    provider: PaymentProvider.PAYPAL,
    label: 'PayPal',
    requiredCredentials: ['clientId', 'clientSecret'],
    credentialFields: [
      { key: 'clientId', label: 'Client ID' },
      { key: 'clientSecret', label: 'Client secret' },
    ],
    configurationFields: ['mode', 'webhookId'],
  },
];

@Injectable()
export class PaymentProviderSettingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  async listForOwner() {
    const storedSettings = await this.prisma.paymentProviderSetting.findMany();
    const storedByProvider = new Map(
      storedSettings.map((setting) => [setting.provider, setting]),
    );
    const loadedProviders = await Promise.all(
      PROVIDER_DEFINITIONS.map((definition) =>
        this.loadProvider(definition.provider),
      ),
    );
    const storedDefault = storedSettings.find(
      (setting) => setting.isDefault && setting.enabled,
    )?.provider;
    const fallbackDefault =
      storedDefault ??
      loadedProviders.find(
        (provider) =>
          provider.provider === PaymentProvider.PAYSTACK &&
          provider.enabled &&
          provider.configured,
      )?.provider ??
      loadedProviders.find(
        (provider) => provider.enabled && provider.configured,
      )?.provider;

    return PROVIDER_DEFINITIONS.map((definition, index) => {
        const provider = loadedProviders[index];
        return {
          provider: definition.provider,
          label: definition.label,
          enabled: provider.enabled,
          isDefault:
            provider.isDefault ||
            (!storedDefault && definition.provider === fallbackDefault),
          configured: provider.configured,
          credentials: definition.credentialFields.map((field) => ({
            ...field,
            configured: Boolean(provider.credentials[field.key]),
          })),
          configuration: provider.configuration,
          stored: storedByProvider.has(definition.provider),
        };
      });
  }

  async listPublicProviders(currency: Currency) {
    const providers = await Promise.all(
      PROVIDER_DEFINITIONS.filter(
        ({ provider }) => provider !== PaymentProvider.MANUAL,
      ).map(({ provider, label }) => this.loadProvider(provider).then((config) => ({
        provider,
        label:
          provider === PaymentProvider.PAYPAL && currency === Currency.NGN
            ? undefined
            : label,
        enabled:
          config.enabled &&
          config.configured &&
          !(provider === PaymentProvider.PAYPAL && currency === Currency.NGN),
        isDefault: config.isDefault,
      }))),
    );

    const enabled = providers.filter(
      (provider): provider is typeof provider & { label: string } =>
        provider.enabled && Boolean(provider.label),
    );
    if (!enabled.some((provider) => provider.isDefault) && enabled.length) {
      const paystack = enabled.find(
        (provider) => provider.provider === PaymentProvider.PAYSTACK,
      );
      (paystack ?? enabled[0]).isDefault = true;
    }
    return enabled;
  }

  async getDefaultProvider(currency: Currency) {
    const providers = await this.listPublicProviders(currency);
    const provider = providers.find((candidate) => candidate.isDefault);
    if (!provider) {
      throw new ServiceUnavailableException(
        'No online payment provider is currently configured.',
      );
    }
    return provider.provider;
  }

  async getProvider(
    provider: PaymentProvider,
    requireEnabled = true,
  ): Promise<LoadedPaymentProvider> {
    const loaded = await this.loadProvider(provider);
    if ((requireEnabled && !loaded.enabled) || !loaded.configured) {
      throw new ServiceUnavailableException(
        `${provider} is not configured${requireEnabled ? ' and enabled' : ''} for payments.`,
      );
    }
    return loaded;
  }

  async save(
    input: {
      provider: PaymentProvider;
      enabled: boolean;
      isDefault: boolean;
      credentials?: Record<string, string>;
      configuration?: Record<string, string>;
    },
  ) {
    const definition = PROVIDER_DEFINITIONS.find(
      (item) => item.provider === input.provider,
    );
    if (!definition) {
      throw new BadRequestException('Unsupported payment provider.');
    }
    if (input.isDefault && !input.enabled) {
      throw new BadRequestException('A disabled provider cannot be the default.');
    }

    const current = await this.loadProvider(input.provider);
    const credentials = { ...current.credentials };
    for (const [key, value] of Object.entries(input.credentials ?? {})) {
      if (!definition.credentialFields.some((field) => field.key === key)) {
        throw new BadRequestException(`Unsupported ${input.provider} credential field.`);
      }
      if (typeof value !== 'string') {
        throw new BadRequestException('Payment credentials must be text values.');
      }
      if (value.trim()) credentials[key] = value.trim();
    }

    const configuration = { ...current.configuration };
    for (const [key, value] of Object.entries(input.configuration ?? {})) {
      if (!definition.configurationFields.includes(key)) {
        throw new BadRequestException(`Unsupported ${input.provider} configuration field.`);
      }
      if (typeof value !== 'string') {
        throw new BadRequestException('Payment configuration values must be text.');
      }
      if (value.trim()) configuration[key] = value.trim();
    }
    for (const [key, value] of Object.entries(credentials)) {
      if (!value.trim()) delete credentials[key];
    }
    this.validateConfiguration(input.provider, configuration);

    const missing = definition.requiredCredentials.filter(
      (key) => !credentials[key],
    );
    if (input.enabled && missing.length) {
      throw new BadRequestException(
        `Add the required ${input.provider} credentials before enabling it.`,
      );
    }
    if (Object.keys(credentials).length) {
      this.encryptionKey();
    }

    const encryptedCredentials = Object.keys(credentials).length
      ? this.encrypt(JSON.stringify(credentials))
      : null;
    const serializedConfiguration = Object.keys(configuration).length
      ? JSON.stringify(configuration)
      : null;
    const isDefault = input.enabled && input.isDefault;

    await this.prisma.$transaction(async (transaction) => {
      if (isDefault) {
        await transaction.paymentProviderSetting.updateMany({
          where: { provider: { not: input.provider } },
          data: { isDefault: false },
        });
      }
      await transaction.paymentProviderSetting.upsert({
        where: { provider: input.provider },
        create: {
          provider: input.provider,
          enabled: input.enabled,
          isDefault,
          encryptedCredentials,
          configuration: serializedConfiguration,
        },
        update: {
          enabled: input.enabled,
          isDefault,
          encryptedCredentials,
          configuration: serializedConfiguration,
        },
      });
    });

    return this.listForOwner();
  }

  private async loadProvider(
    provider: PaymentProvider,
  ): Promise<LoadedPaymentProvider> {
    const stored = await this.prisma.paymentProviderSetting.findUnique({
      where: { provider },
    });
    if (stored) {
      const credentials = this.decrypt(stored.encryptedCredentials);
      if (provider === PaymentProvider.PAYSTACK) {
        const environmentSecret = this.paystackEnvironmentSecret();
        if (environmentSecret) credentials.secretKey = environmentSecret;
      }
      return {
        provider,
        enabled: stored.enabled,
        isDefault: stored.isDefault,
        configured: this.hasRequiredCredentials(provider, credentials),
        credentials,
        configuration: this.parseConfiguration(stored.configuration),
      };
    }

    const fallback = this.environmentProvider(provider);
    return {
      ...fallback,
      isDefault: false,
    };
  }

  private environmentProvider(provider: PaymentProvider): LoadedPaymentProvider {
    const credentials: ProviderConfiguration = {};
    const configuration: ProviderConfiguration = {};

    switch (provider) {
      case PaymentProvider.PAYSTACK:
        credentials.secretKey = this.paystackEnvironmentSecret();
        break;
      case PaymentProvider.FLUTTERWAVE:
        credentials.secretKey = this.configService.get<string>('FLUTTERWAVE_SECRET_KEY') ?? '';
        credentials.webhookHash = this.configService.get<string>('FLUTTERWAVE_WEBHOOK_HASH') ?? '';
        break;
      case PaymentProvider.OPAY:
        credentials.publicKey = this.configService.get<string>('OPAY_PUBLIC_KEY') ?? '';
        credentials.secretKey = this.configService.get<string>('OPAY_SECRET_KEY') ?? '';
        credentials.merchantId = this.configService.get<string>('OPAY_MERCHANT_ID') ?? '';
        configuration.baseUrl = this.configService.get<string>('OPAY_BASE_URL') ?? '';
        break;
      case PaymentProvider.PAYPAL:
        credentials.clientId = this.configService.get<string>('PAYPAL_CLIENT_ID') ?? '';
        credentials.clientSecret = this.configService.get<string>('PAYPAL_CLIENT_SECRET') ?? '';
        configuration.mode = this.configService.get<string>('PAYPAL_MODE') ?? 'live';
        configuration.webhookId = this.configService.get<string>('PAYPAL_WEBHOOK_ID') ?? '';
        break;
      case PaymentProvider.MANUAL:
        break;
    }

    const configured = this.hasRequiredCredentials(provider, credentials);
    return {
      provider,
      enabled: configured,
      isDefault: false,
      configured,
      credentials,
      configuration,
    };
  }

  private paystackEnvironmentSecret() {
    const mode =
      this.configService.get<string>('PAYSTACK_MODE')?.trim().toUpperCase() ===
      'LIVE'
        ? 'LIVE'
        : 'TEST';
    const modeSecret = this.configService
      .get<string>(`PAYSTACK_${mode}_SECRET_KEY`)
      ?.trim();
    if (modeSecret) return modeSecret;
    return this.configService.get<string>('PAYSTACK_SECRET_KEY')?.trim() ?? '';
  }

  private hasRequiredCredentials(
    provider: PaymentProvider,
    credentials: ProviderConfiguration,
  ) {
    const definition = PROVIDER_DEFINITIONS.find(
      (item) => item.provider === provider,
    );
    return Boolean(
      definition?.requiredCredentials.every((key) => Boolean(credentials[key])),
    );
  }

  private validateConfiguration(
    provider: PaymentProvider,
    configuration: ProviderConfiguration,
  ) {
    if (
      provider === PaymentProvider.PAYPAL &&
      configuration.mode &&
      !['sandbox', 'live'].includes(configuration.mode)
    ) {
      throw new BadRequestException('PayPal mode must be sandbox or live.');
    }
    if (provider === PaymentProvider.OPAY && configuration.baseUrl) {
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(configuration.baseUrl);
      } catch {
        throw new BadRequestException('OPay base URL is invalid.');
      }
      const allowedBaseUrls = [
        'https://liveapi.opaycheckout.com',
        'https://sandboxapi.opaycheckout.com',
      ];
      if (
        parsedUrl.protocol !== 'https:' ||
        !allowedBaseUrls.includes(parsedUrl.origin) ||
        parsedUrl.pathname !== '/' ||
        parsedUrl.search ||
        parsedUrl.hash
      ) {
        throw new BadRequestException(
          'Use the official OPay live or sandbox API URL.',
        );
      }
      configuration.baseUrl = parsedUrl.origin;
    }
  }

  private parseConfiguration(value: string | null) {
    if (!value) return {};
    try {
      const parsed = JSON.parse(value) as unknown;
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        Object.values(parsed).every((item) => typeof item === 'string')
      ) {
        return parsed as ProviderConfiguration;
      }
    } catch {
      throw new ServiceUnavailableException(
        'Stored payment provider configuration is invalid.',
      );
    }
    throw new ServiceUnavailableException(
      'Stored payment provider configuration is invalid.',
    );
  }

  private encryptionKey() {
    const encoded = this.configService.get<string>(
      'PAYMENT_CONFIG_ENCRYPTION_KEY',
    );
    const key = encoded ? Buffer.from(encoded, 'base64') : Buffer.alloc(0);
    if (!encoded || key.length !== 32) {
      throw new ServiceUnavailableException(
        'Set PAYMENT_CONFIG_ENCRYPTION_KEY to a base64-encoded 32-byte key before saving gateway credentials.',
      );
    }
    return key;
  }

  private encrypt(value: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.encryptionKey(), iv);
    const encrypted = Buffer.concat([
      cipher.update(value, 'utf8'),
      cipher.final(),
    ]);
    return [
      iv.toString('base64'),
      cipher.getAuthTag().toString('base64'),
      encrypted.toString('base64'),
    ].join('.');
  }

  private decrypt(value: string | null): ProviderConfiguration {
    if (!value) return {};
    const [encodedIv, encodedTag, encodedData] = value.split('.');
    if (!encodedIv || !encodedTag || !encodedData) {
      throw new ServiceUnavailableException(
        'Stored payment credentials cannot be decrypted.',
      );
    }
    try {
      const decipher = createDecipheriv(
        'aes-256-gcm',
        this.encryptionKey(),
        Buffer.from(encodedIv, 'base64'),
      );
      decipher.setAuthTag(Buffer.from(encodedTag, 'base64'));
      const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encodedData, 'base64')),
        decipher.final(),
      ]).toString('utf8');
      const parsed = JSON.parse(decrypted) as unknown;
      if (
        parsed &&
        typeof parsed === 'object' &&
        !Array.isArray(parsed) &&
        Object.values(parsed).every((item) => typeof item === 'string')
      ) {
        return parsed as ProviderConfiguration;
      }
    } catch {
      throw new ServiceUnavailableException(
        'Stored payment credentials cannot be decrypted.',
      );
    }
    throw new ServiceUnavailableException(
      'Stored payment credentials cannot be decrypted.',
    );
  }
}
