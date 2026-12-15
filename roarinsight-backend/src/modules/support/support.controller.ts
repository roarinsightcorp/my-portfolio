import { BadRequestException, Body, Controller, Get, Headers, Param, Patch, Post, Query, Req, ForbiddenException } from '@nestjs/common';
import { IsArray, IsBoolean, IsEmail, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Request } from 'express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../identity/decorators/current-user.decorator';
import { Public } from '../identity/decorators/public.decorator';
import { SupportService } from './support.service';

class CreateWorkspaceDto { @IsString() @MaxLength(120) name!: string; }
class UpdateConfigDto {
  @IsOptional() @IsString() @MaxLength(80) displayName?: string;
  @IsOptional() @IsString() @MaxLength(500) welcomeText?: string;
  @IsOptional() @IsString() @MaxLength(20) primaryColor?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) allowedDomains?: string[];
  @IsOptional() @IsBoolean() enabled?: boolean;
}
class PublicMessageDto { @IsString() @MinLength(1) @MaxLength(1200) content!: string; @IsOptional() @IsString() conversationId?: string; }
class ChatMessageDto { @IsIn(['user', 'assistant']) role!: 'user' | 'assistant'; @IsString() @MinLength(1) @MaxLength(1200) content!: string; }
class ChatDto { @IsArray() messages!: ChatMessageDto[]; }
class WorkspaceQueryDto { @IsString() workspaceId!: string; }
class FaqDto {
  @IsString() @MinLength(3) @MaxLength(300) question!: string;
  @IsString() @MinLength(2) @MaxLength(10000) answer!: string;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
}
class FaqUpdateDto {
  @IsOptional() @IsString() @MinLength(3) @MaxLength(300) question?: string;
  @IsOptional() @IsString() @MinLength(2) @MaxLength(10000) answer?: string;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
  @IsOptional() @IsIn(['DRAFT','PENDING_REVIEW','PUBLISHED','REJECTED','ARCHIVED']) status?: string;
}
class PublicRequestDto {
  @IsString() @MinLength(2) @MaxLength(120) name!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(2) @MaxLength(200) subject!: string;
  @IsString() @MinLength(5) @MaxLength(10000) message!: string;
}
class WidgetChatDto { @IsString() @MinLength(1) @MaxLength(1200) content!: string; @IsOptional() @IsString() conversationId?: string; }
class CreditPurchaseDto { @IsString() packageId!: string; }
class CreditPurchaseVerifyDto { @IsString() @MinLength(8) @MaxLength(100) reference!: string; }
class SubscriptionPurchaseDto { @IsString() planId!: string; }
class BillingSettingsDto {
  @IsOptional() @IsInt() @Min(1) creditsPerUsd?: number;
  @IsOptional() @IsNumber() @Min(0.0001) usdNgnExchangeRate?: number;
  @IsOptional() @IsNumber() @Min(0.0001) targetCoverageMultiplier?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}
class CreditPackageUpdateDto {
  @IsOptional() @IsString() @MaxLength(100) name?: string;
  @IsOptional() @IsInt() @Min(1) credits?: number;
  @IsOptional() @IsInt() @Min(1) priceNgn?: number;
  @IsOptional() @IsBoolean() active?: boolean;
}
class CreditPackageDto {
  @IsString() @MaxLength(40) code!: string;
  @IsString() @MaxLength(100) name!: string;
  @IsInt() @Min(1) @Max(100000000) credits!: number;
  @IsInt() @Min(1) priceNgn!: number;
  @IsBoolean() active!: boolean;
}
class SubscriptionPlanDto {
  @IsString() @MaxLength(40) code!: string;
  @IsString() @MaxLength(100) name!: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsInt() @Min(0) monthlyPriceNgn!: number;
  @IsInt() @Min(0) monthlyIncludedCredits!: number;
  @IsInt() @Min(1) @Max(1000) seatLimit!: number;
  @IsOptional() @IsInt() @Min(1) maxWorkspaces?: number;
  @IsOptional() @IsObject() features?: Record<string, boolean>;
  @IsOptional() @IsBoolean() customPrice?: boolean;
  @IsBoolean() active!: boolean;
}
class SubscriptionPlanUpdateDto {
  @IsOptional() @IsString() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @IsOptional() @IsInt() @Min(0) monthlyPriceNgn?: number;
  @IsOptional() @IsInt() @Min(0) monthlyIncludedCredits?: number;
  @IsOptional() @IsInt() @Min(1) @Max(1000) seatLimit?: number;
  @IsOptional() @IsInt() @Min(1) maxWorkspaces?: number;
  @IsOptional() @IsObject() features?: Record<string, boolean>;
  @IsOptional() @IsBoolean() customPrice?: boolean;
  @IsOptional() @IsBoolean() active?: boolean;
}

function assertPlatformAdmin(roles: string[]) {
  if (!roles.some((role) => ['ADMIN', 'SUPER_ADMIN'].includes(role))) throw new ForbiddenException('Platform administrator access is required.');
}

@ApiTags('Support Intelligence')
@ApiBearerAuth()
@Controller('support')
export class SupportController {
  constructor(private readonly support: SupportService) {}
  @Public() @Post('chat') chat(@Body() dto: ChatDto) {
    if (!dto.messages?.length || dto.messages.length > 12 || dto.messages[dto.messages.length - 1].role !== 'user') throw new BadRequestException('Invalid chat messages.');
    return this.support.chat(dto.messages);
  }
  @Post('workspaces') create(@CurrentUser('id') userId: string, @Body() dto: CreateWorkspaceDto) { return this.support.createWorkspace(userId, dto.name); }
  @Get('workspaces') list(@CurrentUser('id') userId: string) { return this.support.listWorkspaces(userId); }
  @Patch('workspaces/:id/chatbot') update(@CurrentUser('id') userId: string, @Param('id') id: string, @Body() dto: UpdateConfigDto) { return this.support.updateConfig(userId, id, dto); }
  @Get('dashboard') dashboard(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.dashboard(userId, query.workspaceId); }
  @Get('conversations') conversations(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.conversations(userId, query.workspaceId); }
  @Get('requests') requests(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.requests(userId, query.workspaceId); }
  @Get('faqs') listFaqs(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.faqs(userId, query.workspaceId); }
  @Post('faqs') createFaq(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto, @Body() dto: FaqDto) { return this.support.createFaq(userId, query.workspaceId, dto); }
  @Patch('faqs/:faqId') updateFaq(@CurrentUser('id') userId: string, @Param('faqId') faqId: string, @Query() query: WorkspaceQueryDto, @Body() dto: FaqUpdateDto) { return this.support.updateFaq(userId, query.workspaceId, faqId, dto); }
  @Get('wallet') wallet(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.wallet(userId, query.workspaceId); }
  @Get('subscription') workspaceSubscription(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.workspaceSubscription(userId, query.workspaceId); }
  @Get('credit-packages') packages() { return this.support.listCreditPackages(); }
  @Post('payments/initialize') initializePurchase(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto, @Body() dto: CreditPurchaseDto) { return this.support.initializeCreditPurchase(userId, query.workspaceId, dto.packageId); }
  @Post('payments/verify') verifyCreditPurchase(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto, @Body() dto: CreditPurchaseVerifyDto) { return this.support.verifyCreditPurchase(userId, query.workspaceId, dto.reference); }
  @Post('subscriptions/initialize') initializeSubscription(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto, @Body() dto: SubscriptionPurchaseDto) { return this.support.initializeSubscriptionPurchase(userId, query.workspaceId, dto.planId); }
  @Post('subscriptions/cancel') cancelSubscription(@CurrentUser('id') userId: string, @Query() query: WorkspaceQueryDto) { return this.support.cancelWorkspaceSubscription(userId, query.workspaceId); }
  @Get('plans') plans() { return this.support.listPlans(); }
  @Post('management/credit-packages') createPackage(@CurrentUser() user: { id: string; roles: string[] }, @Body() dto: CreditPackageDto) { assertPlatformAdmin(user.roles); return this.support.createCreditPackage(dto); }
  @Post('management/plans') createPlan(@CurrentUser() user: { id: string; roles: string[] }, @Body() dto: SubscriptionPlanDto) { assertPlatformAdmin(user.roles); return this.support.createPlan(dto); }
  @Get('management/billing') billingSettings(@CurrentUser() user: { roles: string[] }) { assertPlatformAdmin(user.roles); return this.support.billingSettings(); }
  @Get('management/credit-packages') allCreditPackages(@CurrentUser() user: { roles: string[] }) { assertPlatformAdmin(user.roles); return this.support.listAllCreditPackages(); }
  @Get('management/plans') allPlans(@CurrentUser() user: { roles: string[] }) { assertPlatformAdmin(user.roles); return this.support.listAllPlans(); }
  @Patch('management/billing') updateBillingSettings(@CurrentUser() user: { id: string; roles: string[] }, @Body() dto: BillingSettingsDto) { assertPlatformAdmin(user.roles); return this.support.updateBillingSettings(dto, user.id); }
  @Patch('management/credit-packages/:id') updateCreditPackage(@CurrentUser() user: { roles: string[] }, @Param('id') id: string, @Body() dto: CreditPackageUpdateDto) { assertPlatformAdmin(user.roles); return this.support.updateCreditPackage(id, dto); }
  @Patch('management/plans/:id') updatePlan(@CurrentUser() user: { roles: string[] }, @Param('id') id: string, @Body() dto: SubscriptionPlanUpdateDto) { assertPlatformAdmin(user.roles); return this.support.updatePlan(id, dto); }
  @Public() @Post('webhooks/paystack') paystackWebhook(@Req() request: Request & { rawBody?: Buffer }, @Headers('x-paystack-signature') signature?: string) { if (!request.rawBody) throw new BadRequestException('Missing signed request body.'); return this.support.handlePaystackWebhook(request.rawBody, signature); }
  @Public() @Get('public/:publicId/faqs') faqs(@Param('publicId') publicId: string) { return this.support.publicFaqs(publicId); }
  @Public() @Get('public/:publicId/config') config(@Param('publicId') publicId: string, @Headers('origin') origin?: string) { return this.support.publicConfig(publicId, origin); }
  @Public() @Post('public/:publicId/chat') widgetChat(@Param('publicId') publicId: string, @Body() dto: WidgetChatDto, @Headers('origin') origin?: string) { return this.support.widgetChat(publicId, dto.conversationId, dto.content, origin); }
  @Public() @Post('public/:publicId/messages') message(@Param('publicId') publicId: string, @Body() dto: PublicMessageDto, @Headers('origin') origin?: string) { return this.support.addPublicMessage(publicId, dto.conversationId, dto.content, origin); }
  @Public() @Post('public/:publicId/requests') publicRequest(@Param('publicId') publicId: string, @Body() dto: PublicRequestDto, @Headers('origin') origin?: string) { return this.support.createPublicRequest(publicId, dto, origin); }
}
