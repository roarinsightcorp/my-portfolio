import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { Currency, PaymentProvider } from '../../../generated/prisma/client';
import { RoleName } from '../../common/constants/roles';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Permissions } from '../identity/decorators/permissions.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { Roles } from '../identity/decorators/roles.decorator';
import { AuthenticatedUser } from '../identity/interfaces/authenticated-user.interface';
import {
  ProductFileCompleteDto,
  ProductFileUploadDto,
} from '../media/dto';
import { CommerceService } from './commerce.service';
import {
  AdminInvoiceQueryDto,
  AdminOrderQueryDto,
  AdminPaymentQueryDto,
  AddToCartDto,
  AdminUpdateQuoteDto,
  CheckoutDto,
  CreateCouponDto,
  CreateSolutionQuoteDto,
  CreateSubscriptionDto,
  InitializePaymentDto,
  PublicInvoicePaymentDto,
  RefundPaymentDto,
  UpdateCouponDto,
  UpdatePaymentProviderSettingDto,
  UpdateOrderAdminDto,
  ValidateCouponDto,
} from './dto/commerce.dto';
import {
  CreateManagedProductDto,
  UpdateManagedProductDto,
} from './dto/product-management.dto';
import { PaymentsService } from './payments.service';
import { PaymentProviderSettingsService } from './gateways/payment-provider-settings.service';
import { QuotesService } from './quotes.service';

@ApiTags('Commerce, Quotes, Invoices & Payments')
@Controller('commerce')
export class CommerceController {
  constructor(
    private readonly quotesService: QuotesService,
    private readonly commerceService: CommerceService,
    private readonly paymentsService: PaymentsService,
    private readonly paymentProviderSettings: PaymentProviderSettingsService,
  ) {}

  // ---- Quotes & Solution Configurator ----

  @Public()
  @Post('quotes')
  @ApiOperation({ summary: 'Submit a configured solution quote request' })
  submitQuote(
    @Body() dto: CreateSolutionQuoteDto,
    @CurrentUser('id') userId?: string,
  ) {
    return this.quotesService.createQuote(dto, userId);
  }

  @ApiBearerAuth()
  @Get('quotes/mine')
  @ApiOperation({ summary: 'List quotes belonging to current user' })
  myQuotes(@CurrentUser('id') userId: string) {
    return this.quotesService.listMyQuotes(userId);
  }

  @ApiBearerAuth()
  @Permissions('commerce.quotes.read')
  @Get('quotes')
  @ApiOperation({ summary: 'List all quotes (Admin)' })
  listAllQuotes(@Query() query: PaginationQueryDto) {
    return this.quotesService.listAllQuotes(query);
  }

  @ApiBearerAuth()
  @Permissions('commerce.quotes.update')
  @Patch('quotes/:id')
  @ApiOperation({ summary: 'Update quote status, pricing, or notes (Admin)' })
  adminUpdateQuote(
    @Param('id') id: string,
    @Body() dto: AdminUpdateQuoteDto,
  ) {
    return this.quotesService.adminUpdateQuote(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.orders.read')
  @Get('orders')
  @ApiOperation({ summary: 'List all orders (Admin)' })
  listOrders(@Query() query: AdminOrderQueryDto) {
    return this.commerceService.listOrders(query);
  }

  @ApiBearerAuth()
  @Permissions('commerce.orders.update')
  @Patch('orders/:id')
  @ApiOperation({ summary: 'Update order fulfillment status or internal notes (Admin)' })
  updateOrder(
    @Param('id') id: string,
    @Body() dto: UpdateOrderAdminDto,
  ) {
    return this.commerceService.updateOrder(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.invoices.read')
  @Get('invoices')
  @ApiOperation({ summary: 'List all invoices (Admin)' })
  listInvoices(@Query() query: AdminInvoiceQueryDto) {
    return this.commerceService.listInvoices(query);
  }

  @ApiBearerAuth()
  @Permissions('commerce.invoices.update')
  @Post('invoices/:id/payment-link')
  @ApiOperation({ summary: 'Create a time-limited customer payment link (Admin)' })
  createPaymentLink(@Param('id') id: string) {
    return this.paymentsService.createPaymentLink(id);
  }

  @ApiBearerAuth()
  @Permissions('commerce.payments.read')
  @Get('payments')
  @ApiOperation({ summary: 'List all payment attempts (Admin)' })
  listPayments(@Query() query: AdminPaymentQueryDto) {
    return this.paymentsService.listPayments(query);
  }

  @ApiBearerAuth()
  @Permissions('commerce.payments.configure')
  @Roles(RoleName.SUPER_ADMIN)
  @Get('management/payment-providers')
  @ApiOperation({ summary: 'List configurable payment providers for the owner' })
  listPaymentProviders() {
    return this.paymentProviderSettings.listForOwner();
  }

  @ApiBearerAuth()
  @Permissions('commerce.payments.configure')
  @Roles(RoleName.SUPER_ADMIN)
  @Patch('management/payment-providers')
  @ApiOperation({ summary: 'Save a payment provider configuration' })
  updatePaymentProvider(
    @Body() dto: UpdatePaymentProviderSettingDto,
  ) {
    return this.paymentProviderSettings.save(dto);
  }

  @ApiBearerAuth()
  @Post('quotes/:id/accept')
  @ApiOperation({ summary: 'Accept a quote and convert it into an Order + Invoice' })
  acceptQuote(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const isAdmin =
      user.roles.includes(RoleName.SUPER_ADMIN) ||
      user.roles.includes(RoleName.ADMIN) ||
      user.roles.includes(RoleName.MANAGER);
    return this.quotesService.acceptAndConvertToOrder(id, user.id, isAdmin);
  }

  // ---- Digital Products & Cart ----

  @Public()
  @Get('products')
  @ApiOperation({ summary: 'List published digital products' })
  listProducts() {
    return this.commerceService.listProducts();
  }

  @Public()
  @Get('products/:slug')
  @ApiOperation({ summary: 'Get digital product details by slug' })
  getProduct(@Param('slug') slug: string) {
    return this.commerceService.getProductBySlug(slug);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.read')
  @Get('management/products')
  @ApiOperation({ summary: 'List all products for catalog managers' })
  listManagedProducts() {
    return this.commerceService.listManagedProducts();
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.create')
  @Post('management/products')
  @ApiOperation({ summary: 'Create a product' })
  createManagedProduct(@Body() dto: CreateManagedProductDto) {
    return this.commerceService.createManagedProduct(dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.update')
  @Patch('management/products/:id')
  @ApiOperation({ summary: 'Update a product' })
  updateManagedProduct(
    @Param('id') id: string,
    @Body() dto: UpdateManagedProductDto,
  ) {
    return this.commerceService.updateManagedProduct(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.delete')
  @Delete('management/products/:id')
  @ApiOperation({ summary: 'Archive a product' })
  deleteManagedProduct(@Param('id') id: string) {
    return this.commerceService.deleteManagedProduct(id);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.update')
  @Post('management/products/:productId/files/upload-url')
  @ApiOperation({ summary: 'Create a short-lived private R2 upload URL' })
  createProductFileUploadUrl(
    @Param('productId') productId: string,
    @Body() dto: ProductFileUploadDto,
  ) {
    return this.commerceService.createProductFileUploadUrl(productId, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.update')
  @Post('management/products/:productId/files')
  @ApiOperation({ summary: 'Register a completed private product file upload' })
  completeProductFileUpload(
    @Param('productId') productId: string,
    @Body() dto: ProductFileCompleteDto,
  ) {
    return this.commerceService.completeProductFileUpload(productId, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.read')
  @Get('management/products/:productId/files')
  @ApiOperation({ summary: 'List private files attached to a product' })
  listProductFiles(@Param('productId') productId: string) {
    return this.commerceService.listProductFiles(productId);
  }

  @ApiBearerAuth()
  @Permissions('commerce.products.update')
  @Delete('management/products/:productId/files/:fileId')
  @ApiOperation({ summary: 'Delete a private file attached to a product' })
  deleteProductFile(
    @Param('productId') productId: string,
    @Param('fileId') fileId: string,
  ) {
    return this.commerceService.deleteProductFile(productId, fileId);
  }

  // ---- Coupons & Subscriptions ----

  @ApiBearerAuth()
  @Permissions('commerce.coupons.read')
  @Get('management/coupons')
  @ApiOperation({ summary: 'List all coupons (Admin)' })
  listCoupons() {
    return this.commerceService.listCoupons();
  }

  @ApiBearerAuth()
  @Permissions('commerce.coupons.create')
  @Post('management/coupons')
  @ApiOperation({ summary: 'Create a coupon (Admin)' })
  createCoupon(@Body() dto: CreateCouponDto) {
    return this.commerceService.createCoupon(dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.coupons.update')
  @Patch('management/coupons/:id')
  @ApiOperation({ summary: 'Update a coupon (Admin)' })
  updateCoupon(@Param('id') id: string, @Body() dto: UpdateCouponDto) {
    return this.commerceService.updateCoupon(id, dto);
  }

  @ApiBearerAuth()
  @Permissions('commerce.coupons.delete')
  @Delete('management/coupons/:id')
  @ApiOperation({ summary: 'Delete a coupon (Admin)' })
  deleteCoupon(@Param('id') id: string) {
    return this.commerceService.deleteCoupon(id);
  }

  @ApiBearerAuth()
  @Post('cart/validate-coupon')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview coupon discount against current cart' })
  validateCoupon(
    @CurrentUser('id') userId: string,
    @Body() dto: ValidateCouponDto,
  ) {
    return this.commerceService.validateCartCoupon(userId, dto);
  }

  @ApiBearerAuth()
  @Get('subscriptions/mine')
  @ApiOperation({ summary: 'List subscriptions belonging to current user' })
  mySubscriptions(@CurrentUser('id') userId: string) {
    return this.commerceService.listMySubscriptions(userId);
  }

  @ApiBearerAuth()
  @Permissions('commerce.orders.read')
  @Get('management/subscriptions')
  @ApiOperation({ summary: 'List all customer subscriptions (Admin)' })
  listManagedSubscriptions() {
    return this.commerceService.listManagedSubscriptions();
  }

  @ApiBearerAuth()
  @Post('subscriptions')
  @ApiOperation({ summary: 'Create a recurring subscription record' })
  createSubscription(
    @CurrentUser('id') userId: string,
    @Body() dto: CreateSubscriptionDto,
  ) {
    return this.commerceService.createSubscription(userId, dto);
  }

  @ApiBearerAuth()
  @Post('subscriptions/:id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an active subscription' })
  cancelSubscription(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const isAdmin =
      user.roles.includes(RoleName.SUPER_ADMIN) ||
      user.roles.includes(RoleName.ADMIN) ||
      user.roles.includes(RoleName.MANAGER);
    return this.commerceService.cancelSubscription(id, user.id, isAdmin);
  }

  @ApiBearerAuth()
  @Get('cart')
  @ApiOperation({ summary: 'Get current user shopping cart' })
  getCart(@CurrentUser('id') userId: string) {
    return this.commerceService.getCart(userId);
  }

  @ApiBearerAuth()
  @Post('cart/items')
  @ApiOperation({ summary: 'Add product to cart' })
  addToCart(@CurrentUser('id') userId: string, @Body() dto: AddToCartDto) {
    return this.commerceService.addToCart(userId, dto);
  }

  @ApiBearerAuth()
  @Delete('cart/items/:productId')
  @ApiOperation({ summary: 'Remove product from cart' })
  removeFromCart(
    @CurrentUser('id') userId: string,
    @Param('productId') productId: string,
  ) {
    return this.commerceService.removeFromCart(userId, productId);
  }

  @ApiBearerAuth()
  @Post('checkout')
  @ApiOperation({ summary: 'Checkout cart to create an Order & Invoice' })
  checkout(@CurrentUser('id') userId: string, @Body() dto: CheckoutDto) {
    return this.commerceService.checkoutCart(userId, dto);
  }

  @ApiBearerAuth()
  @Post('courses/:courseId/order')
  @ApiOperation({ summary: 'Create an Order & Invoice for a Future Tech Academy course' })
  orderCourse(
    @CurrentUser('id') userId: string,
    @Param('courseId') courseId: string,
    @Query('currency') currency?: Currency,
  ) {
    return this.commerceService.createCourseOrder(userId, courseId, currency);
  }

  @ApiBearerAuth()
  @Get('orders/mine')
  @ApiOperation({ summary: 'List orders for current user' })
  myOrders(@CurrentUser('id') userId: string) {
    return this.commerceService.listMyOrders(userId);
  }

  @ApiBearerAuth()
  @Get('invoices/mine')
  @ApiOperation({ summary: 'List invoices for current user' })
  myInvoices(@CurrentUser('id') userId: string) {
    return this.commerceService.listMyInvoices(userId);
  }

  @ApiBearerAuth()
  @Get('products/files/:fileId/download')
  @ApiOperation({ summary: 'Get a short-lived download for a purchased product file' })
  downloadProductFile(
    @Param('fileId') fileId: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.commerceService.getProductFileDownload(userId, fileId);
  }

  @ApiBearerAuth()
  @Get('products/files/mine')
  @ApiOperation({ summary: 'List private product files included with paid purchases' })
  myProductFiles(@CurrentUser('id') userId: string) {
    return this.commerceService.listMyProductFiles(userId);
  }

  @ApiBearerAuth()
  @Get('invoices/:id')
  @ApiOperation({ summary: 'Get invoice details by ID' })
  getInvoice(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const isAdmin =
      user.roles.includes(RoleName.SUPER_ADMIN) ||
      user.roles.includes(RoleName.ADMIN);
    return this.commerceService.getInvoice(id, user.id, isAdmin);
  }

  @Public()
  @Get('payment-links/:token')
  @ApiOperation({ summary: 'Get the limited invoice details for a payment link' })
  publicPaymentLink(@Param('token') token: string) {
    return this.paymentsService.getPublicPaymentLink(token);
  }

  @Public()
  @Post('payment-links/:token/pay')
  @ApiOperation({ summary: 'Start checkout with an enabled payment provider' })
  payPaymentLink(
    @Param('token') token: string,
    @Body() dto: PublicInvoicePaymentDto,
  ) {
    return this.paymentsService.initializePublicPaymentLink(
      token,
      dto.installmentMonths,
      dto.amount,
      dto.provider,
    );
  }

  @Public()
  @Post('payment-links/:token/verify/:reference')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a Paystack payment for a payment link' })
  verifyPaymentLink(
    @Param('token') token: string,
    @Param('reference') reference: string,
  ) {
    return this.paymentsService.verifyPublicPaymentLink(token, reference);
  }

  // ---- Payments & Webhooks (Paystack, Flutterwave, OPay, PayPal, Manual) ----

  @ApiBearerAuth()
  @Post('payments/initialize')
  @ApiOperation({ summary: 'Initialize a payment using a configured provider' })
  initializePayment(
    @CurrentUser('id') userId: string,
    @Body() dto: InitializePaymentDto,
  ) {
    return this.paymentsService.initializePayment(userId, dto);
  }

  @ApiBearerAuth()
  @Post('payments/verify/:reference')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify a gateway payment by reference' })
  verifyPayment(
    @Param('reference') reference: string,
    @CurrentUser('id') userId: string,
  ) {
    return this.paymentsService.verifyUserPayment(reference, userId);
  }

  @ApiBearerAuth()
  @Permissions('commerce.payments.verify')
  @Patch('payments/:id/verify-manual')
  @ApiOperation({ summary: 'Approve a manual bank transfer / invoice payment (Admin)' })
  verifyManual(
    @Param('id') paymentId: string,
    @CurrentUser('id') adminId: string,
  ) {
    return this.paymentsService.verifyManualPayment(paymentId, adminId);
  }

  @ApiBearerAuth()
  @Permissions('commerce.payments.refund')
  @Post('payments/:id/refund')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refund a succeeded payment (Admin)' })
  refundPayment(
    @Param('id') paymentId: string,
    @CurrentUser('id') adminId: string,
    @Body() dto: RefundPaymentDto,
  ) {
    return this.paymentsService.refundPayment(paymentId, adminId, dto);
  }

  @Public()
  @Post('webhooks/paystack')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Paystack webhook handler' })
  paystackWebhook(
    @Body() body: Record<string, unknown>,
    @Headers('x-paystack-signature') signature: string | undefined,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
    return this.paymentsService.handleWebhook(
      PaymentProvider.PAYSTACK,
      body,
      raw,
      signature,
    );
  }

  @Public()
  @Post('webhooks/flutterwave')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Flutterwave webhook handler' })
  flutterwaveWebhook(
    @Body() body: Record<string, unknown>,
    @Headers('verif-hash') signature: string | undefined,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
    return this.paymentsService.handleWebhook(
      PaymentProvider.FLUTTERWAVE,
      body,
      raw,
      signature,
    );
  }

  @Public()
  @Post('webhooks/opay')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'OPay webhook handler' })
  opayWebhook(
    @Body() body: Record<string, unknown>,
    @Headers('authorization') signature: string | undefined,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
    return this.paymentsService.handleWebhook(
      PaymentProvider.OPAY,
      body,
      raw,
      signature,
    );
  }

  @Public()
  @Post('webhooks/paypal')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'PayPal webhook handler' })
  paypalWebhook(
    @Body() body: Record<string, unknown>,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() req: Request & { rawBody?: Buffer },
  ) {
    const raw = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(body);
    return this.paymentsService.handleWebhook(
      PaymentProvider.PAYPAL,
      body,
      raw,
      undefined,
      headers,
    );
  }
}
