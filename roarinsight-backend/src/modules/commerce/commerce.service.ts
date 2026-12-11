import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import {
  Currency,
  DiscountType,
  InvoiceStatus,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  Prisma,
  PublishStatus,
  SubscriptionStatus,
} from '../../../generated/prisma/client';
import {
  buildPaginationMeta,
  PaginationQueryDto,
} from '../../common/dto/pagination-query.dto';
import { PrismaService } from '../../database/prisma.service';
import {
  AddToCartDto,
  CheckoutDto,
  CreateCouponDto,
  CreateSubscriptionDto,
  UpdateCouponDto,
  ValidateCouponDto,
} from './dto/commerce.dto';
import { ProductFileCompleteDto, ProductFileUploadDto } from '../media/dto';
import { R2StorageService } from '../media/r2-storage.service';
import {
  CreateManagedProductDto,
  UpdateManagedProductDto,
} from './dto/product-management.dto';

function generateNumber(prefix: string): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${date}-${rand}`;
}

@Injectable()
export class CommerceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly r2Storage: R2StorageService,
  ) {}

  async listProducts() {
    return this.prisma.product.findMany({
      where: { status: PublishStatus.PUBLISHED, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      include: { category: true },
    });
  }

  async getProductBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: { category: true },
    });
    if (!product || product.deletedAt || product.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Product not found.');
    }
    return product;
  }

  async createProductFileUploadUrl(
    productId: string,
    dto: ProductFileUploadDto,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, deletedAt: true },
    });
    if (!product || product.deletedAt) {
      throw new NotFoundException('Product not found.');
    }
    return this.r2Storage.createProductUploadUrl(
      productId,
      dto.filename,
      dto.contentType,
      dto.fileSize,
    );
  }

  async completeProductFileUpload(
    productId: string,
    dto: ProductFileCompleteDto,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, deletedAt: true },
    });
    if (!product || product.deletedAt) {
      throw new NotFoundException('Product not found.');
    }
    const uploaded = await this.r2Storage.verifyUploadedObject(
      dto.objectKey,
      productId,
      dto.fileSize,
      dto.contentType,
    );
    const file = await this.prisma.productFile.create({
      data: {
        productId,
        filename: dto.filename,
        version: dto.version,
        fileSize: uploaded.ContentLength ?? dto.fileSize,
        objectKey: dto.objectKey,
      },
      select: { id: true, filename: true, version: true, fileSize: true },
    });
    return file;
  }

  async getProductFileDownload(userId: string, fileId: string) {
    const file = await this.prisma.productFile.findUnique({
      where: { id: fileId },
      select: {
        id: true,
        filename: true,
        objectKey: true,
        product: {
          select: {
            id: true,
            status: true,
            deletedAt: true,
          },
        },
      },
    });
    if (
      !file ||
      !file.objectKey ||
      file.product.deletedAt ||
      file.product.status !== PublishStatus.PUBLISHED
    ) {
      throw new NotFoundException('Product file not found.');
    }
    const entitlement = await this.prisma.order.findFirst({
      where: {
        userId,
        paymentStatus: PaymentStatus.SUCCESS,
        orderStatus: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
        items: { some: { productId: file.product.id } },
      },
      select: { id: true },
    });
    if (!entitlement) {
      throw new ForbiddenException('A paid purchase is required to download this file.');
    }
    const signed = await this.r2Storage.createDownloadUrl(
      file.objectKey,
      file.filename,
    );
    return { filename: file.filename, ...signed };
  }

  async listMyProductFiles(userId: string) {
    const orders = await this.prisma.order.findMany({
      where: {
        userId,
        paymentStatus: PaymentStatus.SUCCESS,
        orderStatus: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
      },
      select: { items: { select: { productId: true } } },
    });
    const productIds = [
      ...new Set(
        orders.flatMap((order) =>
          order.items.flatMap((item) => (item.productId ? [item.productId] : [])),
        ),
      ),
    ];
    if (!productIds.length) return [];
    return this.prisma.productFile.findMany({
      where: {
        productId: { in: productIds },
        objectKey: { not: null },
        product: { status: PublishStatus.PUBLISHED, deletedAt: null },
      },
      select: {
        id: true,
        filename: true,
        version: true,
        product: { select: { title: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listManagedProducts() {
    return this.prisma.product.findMany({
      orderBy: { updatedAt: 'desc' },
      include: {
        category: true,
        files: { orderBy: { createdAt: 'asc' } },
        _count: { select: { cartItems: true, orderItems: true } },
      },
    });
  }

  async createManagedProduct(dto: CreateManagedProductDto) {
    const { files, ...productData } = dto;
    return this.prisma.product.create({
      data: {
        ...productData,
        ...(files ? { files: { create: files } } : {}),
      },
      include: { category: true, files: true },
    });
  }

  async updateManagedProduct(id: string, dto: UpdateManagedProductDto) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Product not found.');
    }

    const { files, ...productData } = dto;
    return this.prisma.product.update({
      where: { id },
      data: {
        ...productData,
        ...(productData.status && productData.status !== PublishStatus.ARCHIVED
          ? { deletedAt: null }
          : {}),
        ...(files !== undefined
          ? { files: { deleteMany: {}, create: files } }
          : {}),
      },
      include: { category: true, files: true },
    });
  }

  async deleteManagedProduct(id: string) {
    const existing = await this.prisma.product.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Product not found.');
    }
    return this.prisma.product.update({
      where: { id },
      data: { status: PublishStatus.ARCHIVED, deletedAt: new Date() },
    });
  }

  async getCart(userId: string) {
    return this.prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: {
        items: {
          include: { product: true },
        },
      },
    });
  }

  async addToCart(userId: string, dto: AddToCartDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product || product.deletedAt || product.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Product not available.');
    }

    const cart = await this.getCart(userId);
    const qty = dto.quantity ?? 1;

    await this.prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId: dto.productId } },
      update: { quantity: { increment: qty } },
      create: { cartId: cart.id, productId: dto.productId, quantity: qty },
    });

    return this.getCart(userId);
  }

  async removeFromCart(userId: string, productId: string) {
    const cart = await this.getCart(userId);
    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id, productId },
    });
    return this.getCart(userId);
  }

  async checkoutCart(userId: string, dto: CheckoutDto) {
    const cart = await this.getCart(userId);
    if (!cart.items.length) {
      throw new BadRequestException('Your cart is empty.');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) {
      throw new NotFoundException('User not found.');
    }

    const currency = dto.currency ?? Currency.NGN;
    const lineItems = cart.items.map((item) => {
      const unitPrice =
        currency === Currency.USD
          ? (item.product.salePriceUsd ?? item.product.priceUsd)
          : (item.product.salePriceNgn ?? item.product.priceNgn);
      return {
        productId: item.productId,
        title: item.product.title,
        quantity: item.quantity,
        unitPrice,
        total: unitPrice * item.quantity,
      };
    });

    const subtotal = lineItems.reduce((sum, l) => sum + l.total, 0);
    const { couponId, discount } = await this.resolveCoupon(
      dto.couponCode,
      subtotal,
      currency,
    );
    const total = Math.max(0, subtotal - discount);
    const clientName = user.profile
      ? `${user.profile.firstName} ${user.profile.lastName}`
      : user.username;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber: generateNumber('RIC-ORD'),
          userId,
          couponId,
          currency,
          subtotal,
          discount,
          tax: 0,
          total,
          orderStatus: OrderStatus.PENDING,
          paymentStatus: PaymentStatus.PENDING,
          notes: dto.notes,
          items: { create: lineItems },
        },
        include: { items: true },
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: generateNumber('RIC-INV'),
          orderId: order.id,
          userId,
          clientName,
          clientEmail: user.email,
          currency,
          amountDue: total,
          status: InvoiceStatus.ISSUED,
          lineItems,
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      });

      if (couponId) {
        await tx.coupon.update({
          where: { id: couponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return { order, invoice };
    });
  }

  async createCourseOrder(
    userId: string,
    courseId: string,
    currency: Currency = Currency.NGN,
  ) {
    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
    });
    if (!course || course.deletedAt || course.status !== PublishStatus.PUBLISHED) {
      throw new NotFoundException('Course not found.');
    }
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });
    if (!user) throw new NotFoundException('User not found.');

    const unitPrice =
      course.isFree
        ? 0
        : currency === Currency.USD
          ? course.priceUsd
          : course.priceNgn;

    const clientName = user.profile
      ? `${user.profile.firstName} ${user.profile.lastName}`
      : user.username;

    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber: generateNumber('RIC-ORD'),
          userId,
          currency,
          subtotal: unitPrice,
          discount: 0,
          tax: 0,
          total: unitPrice,
          orderStatus: unitPrice === 0 ? OrderStatus.CONFIRMED : OrderStatus.PENDING,
          paymentStatus: unitPrice === 0 ? PaymentStatus.SUCCESS : PaymentStatus.PENDING,
          items: {
            create: [
              {
                courseId: course.id,
                title: course.title,
                quantity: 1,
                unitPrice,
                total: unitPrice,
              },
            ],
          },
        },
        include: { items: true },
      });

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber: generateNumber('RIC-INV'),
          orderId: order.id,
          userId,
          clientName,
          clientEmail: user.email,
          currency,
          amountDue: unitPrice,
          amountPaid: unitPrice === 0 ? 0 : 0,
          status: unitPrice === 0 ? InvoiceStatus.PAID : InvoiceStatus.ISSUED,
          paidAt: unitPrice === 0 ? new Date() : null,
          lineItems: [{ title: course.title, quantity: 1, unitPrice }],
        },
      });

      return { order, invoice };
    });
  }

  async listMyOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { items: true, invoices: true, payments: true },
    });
  }

  async listOrders(query: PaginationQueryDto & {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }) {
    const { page, limit, search, orderStatus, paymentStatus } = query;
    const where: Prisma.OrderWhereInput = {
      ...(orderStatus ? { orderStatus } : {}),
      ...(paymentStatus ? { paymentStatus } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search, mode: 'insensitive' } },
              { notes: { contains: search, mode: 'insensitive' } },
              { user: { email: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          user: { select: { id: true, username: true, email: true } },
          items: true,
          invoices: {
            select: {
              id: true,
              invoiceNumber: true,
              amountDue: true,
              amountPaid: true,
              status: true,
              currency: true,
              payments: {
                select: {
                  id: true,
                  provider: true,
                  reference: true,
                  amount: true,
                  currency: true,
                  status: true,
                  paymentMethod: true,
                  paidAt: true,
                  createdAt: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async updateOrder(id: string, dto: {
    orderStatus?: OrderStatus;
    notes?: string;
  }) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      select: { id: true, orderStatus: true, paymentStatus: true },
    });
    if (!order) {
      throw new NotFoundException('Order not found.');
    }
    if (dto.orderStatus === OrderStatus.REFUNDED) {
      throw new BadRequestException(
        'Refund the payment through the provider before recording a refund status.',
      );
    }
    if (
      dto.orderStatus === OrderStatus.COMPLETED &&
      order.paymentStatus !== PaymentStatus.SUCCESS
    ) {
      throw new ConflictException(
        'An order cannot be completed until its payment is confirmed.',
      );
    }
    if (
      dto.orderStatus === OrderStatus.CANCELLED &&
      order.paymentStatus === PaymentStatus.SUCCESS
    ) {
      throw new ConflictException(
        'A paid order cannot be cancelled without processing a refund.',
      );
    }
    if (dto.orderStatus === undefined && dto.notes === undefined) {
      throw new BadRequestException('Provide an order status or internal note.');
    }

    return this.prisma.order.update({
      where: { id },
      data: dto,
      include: {
        user: { select: { id: true, username: true, email: true } },
        items: true,
      },
    });
  }

  async listInvoices(query: PaginationQueryDto & {
    status?: InvoiceStatus;
  }) {
    const { page, limit, search, status } = query;
    const where: Prisma.InvoiceWhereInput = {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { invoiceNumber: { contains: search, mode: 'insensitive' } },
              { clientName: { contains: search, mode: 'insensitive' } },
              { clientEmail: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.invoice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          invoiceNumber: true,
          orderId: true,
          quoteId: true,
          userId: true,
          clientName: true,
          clientEmail: true,
          currency: true,
          amountDue: true,
          amountPaid: true,
          status: true,
          lineItems: true,
          notes: true,
          dueDate: true,
          issuedAt: true,
          paidAt: true,
          createdAt: true,
          updatedAt: true,
          order: { select: { id: true, orderNumber: true, items: true } },
          payments: {
            select: {
              id: true,
              provider: true,
              reference: true,
              amount: true,
              currency: true,
              status: true,
              paymentMethod: true,
              paidAt: true,
              createdAt: true,
            },
          },
        },
      }),
      this.prisma.invoice.count({ where }),
    ]);

    return { data, meta: buildPaginationMeta(page, limit, total) };
  }

  async listMyInvoices(userId: string) {
    return this.prisma.invoice.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { payments: true },
    });
  }

  async getInvoice(invoiceId: string, userId: string, isAdmin: boolean) {
    const invoice = await this.prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { payments: true, order: { include: { items: true } } },
    });
    if (!invoice) {
      throw new NotFoundException('Invoice not found.');
    }
    if (!isAdmin && invoice.userId !== userId) {
      throw new ForbiddenException('Access denied.');
    }
    return invoice;
  }

  private async resolveCoupon(
    code: string | undefined,
    subtotal: number,
    currency: Currency,
  ): Promise<{ couponId?: string; discount: number }> {
    if (!code) return { discount: 0 };
    const coupon = await this.prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });
    if (!coupon || !coupon.isActive) {
      throw new BadRequestException('Invalid coupon code.');
    }
    if (coupon.expiresAt && coupon.expiresAt < new Date()) {
      throw new BadRequestException('Coupon has expired.');
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      throw new BadRequestException('Coupon usage limit reached.');
    }
    if (coupon.minimumPurchase && subtotal < coupon.minimumPurchase) {
      throw new BadRequestException('Order subtotal does not meet coupon minimum.');
    }
    if (coupon.currency && coupon.currency !== currency) {
      throw new BadRequestException(`Coupon is only valid for ${coupon.currency}.`);
    }

    const discount =
      coupon.discountType === DiscountType.PERCENTAGE
        ? Math.round((subtotal * coupon.value) / 100)
        : coupon.value;

    return { couponId: coupon.id, discount: Math.min(subtotal, discount) };
  }

  async validateCartCoupon(userId: string, dto: ValidateCouponDto) {
    const cart = await this.prisma.cart.findUnique({
      where: { userId },
      include: { items: { include: { product: true } } },
    });
    if (!cart || !cart.items.length) {
      throw new BadRequestException('Your shopping cart is empty.');
    }
    const currency = dto.currency ?? Currency.NGN;
    const subtotal = cart.items.reduce((sum, item) => {
      const unitPrice =
        currency === Currency.NGN
          ? item.product.priceNgn
          : item.product.priceUsd;
      return sum + unitPrice * item.quantity;
    }, 0);
    const { discount } = await this.resolveCoupon(
      dto.couponCode,
      subtotal,
      currency,
    );
    return {
      couponCode: dto.couponCode.trim().toUpperCase(),
      currency,
      subtotal,
      discount,
      total: Math.max(0, subtotal - discount),
    };
  }

  async listCoupons() {
    return this.prisma.coupon.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createCoupon(dto: CreateCouponDto) {
    return this.prisma.coupon.create({
      data: {
        code: dto.code.trim().toUpperCase(),
        discountType: dto.discountType ?? DiscountType.PERCENTAGE,
        value: dto.value,
        currency: dto.currency,
        maxUses: dto.maxUses,
        minimumPurchase: dto.minimumPurchase,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateCoupon(id: string, dto: UpdateCouponDto) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Coupon not found.');
    }
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...(dto.discountType !== undefined ? { discountType: dto.discountType } : {}),
        ...(dto.value !== undefined ? { value: dto.value } : {}),
        ...(dto.currency !== undefined ? { currency: dto.currency } : {}),
        ...(dto.maxUses !== undefined ? { maxUses: dto.maxUses } : {}),
        ...(dto.minimumPurchase !== undefined ? { minimumPurchase: dto.minimumPurchase } : {}),
        ...(dto.expiresAt !== undefined
          ? { expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null }
          : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async deleteCoupon(id: string) {
    const coupon = await this.prisma.coupon.findUnique({ where: { id } });
    if (!coupon) {
      throw new NotFoundException('Coupon not found.');
    }
    return this.prisma.coupon.delete({ where: { id } });
  }

  async listProductFiles(productId: string) {
    return this.prisma.productFile.findMany({
      where: { productId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteProductFile(productId: string, fileId: string) {
    const file = await this.prisma.productFile.findFirst({
      where: { id: fileId, productId },
    });
    if (!file) {
      throw new NotFoundException('Product file not found.');
    }
    if (file.objectKey) {
      await this.r2Storage.deleteObject(file.objectKey).catch(() => undefined);
    }
    return this.prisma.productFile.delete({ where: { id: fileId } });
  }

  async listMySubscriptions(userId: string) {
    return this.prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async listManagedSubscriptions() {
    return this.prisma.subscription.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true, username: true } },
      },
    });
  }

  async createSubscription(userId: string, dto: CreateSubscriptionDto) {
    const now = new Date();
    const periodEnd = new Date(now);
    periodEnd.setMonth(periodEnd.getMonth() + 1);
    return this.prisma.subscription.create({
      data: {
        userId,
        planName: dto.planName.trim(),
        planSlug: dto.planSlug.trim(),
        currency: dto.currency ?? Currency.NGN,
        monthlyAmount: dto.monthlyAmount,
        provider: dto.provider ?? PaymentProvider.PAYSTACK,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
      },
    });
  }

  async cancelSubscription(id: string, userId: string, isAdmin: boolean) {
    const sub = await this.prisma.subscription.findUnique({ where: { id } });
    if (!sub) {
      throw new NotFoundException('Subscription not found.');
    }
    if (!isAdmin && sub.userId !== userId) {
      throw new ForbiddenException('Access denied.');
    }
    return this.prisma.subscription.update({
      where: { id },
      data: {
        status: SubscriptionStatus.CANCELLED,
        cancelledAt: new Date(),
      },
    });
  }
}
