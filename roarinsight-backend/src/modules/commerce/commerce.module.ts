import { Module } from '@nestjs/common';
import { CatalogModule } from '../catalog/catalog.module';
import { EmailModule } from '../identity/email.module';
import { CloudflareMediaModule } from '../media/cloudflare-media.module';
import { CommerceController } from './commerce.controller';
import { CommerceService } from './commerce.service';
import { PaymentGatewayClient } from './gateways/payment-gateway.client';
import { PaymentProviderSettingsService } from './gateways/payment-provider-settings.service';
import { PaymentsService } from './payments.service';
import { QuotesService } from './quotes.service';
import { SupportModule } from '../support/support.module';

@Module({
  imports: [CatalogModule, EmailModule, CloudflareMediaModule, SupportModule],
  controllers: [CommerceController],
  providers: [
    QuotesService,
    CommerceService,
    PaymentsService,
    PaymentGatewayClient,
    PaymentProviderSettingsService,
  ],
  exports: [QuotesService, CommerceService, PaymentsService],
})
export class CommerceModule {}
