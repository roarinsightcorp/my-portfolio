import { BadRequestException, ConflictException } from '@nestjs/common';
import {
  OrderStatus,
  PaymentStatus,
  PublishStatus,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CommerceService } from './commerce.service';

describe('CommerceService admin order updates', () => {
  const prisma = {
    order: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    product: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const r2Storage = {
    createProductUploadUrl: jest.fn(),
    verifyUploadedObject: jest.fn(),
    createDownloadUrl: jest.fn(),
  };
  let service: CommerceService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CommerceService(
      prisma as unknown as PrismaService,
      r2Storage as never,
    );
  });

  it('prevents completing an order before payment is confirmed', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'order-1',
      orderStatus: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
    });

    await expect(
      service.updateOrder('order-1', { orderStatus: OrderStatus.COMPLETED }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it('does not let an admin mark an order refunded without a provider refund', async () => {
    prisma.order.findUnique.mockResolvedValue({
      id: 'order-1',
      orderStatus: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.SUCCESS,
    });

    await expect(
      service.updateOrder('order-1', { orderStatus: OrderStatus.REFUNDED }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.order.update).not.toHaveBeenCalled();
  });

  it('archives products without deleting their history', async () => {
    prisma.product.findUnique.mockResolvedValue({ id: 'product-1' });
    prisma.product.update.mockResolvedValue({ id: 'product-1' });

    await service.deleteManagedProduct('product-1');

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'product-1' },
        data: {
          status: PublishStatus.ARCHIVED,
          deletedAt: expect.any(Date),
        },
      }),
    );
  });

  it('restores an archived product and replaces its editable files on update', async () => {
    prisma.product.findUnique.mockResolvedValue({
      id: 'product-1',
      deletedAt: new Date(),
    });
    prisma.product.update.mockResolvedValue({ id: 'product-1' });
    const files = [
      { filename: 'guide.pdf', url: 'https://example.test/guide.pdf' },
    ];

    await service.updateManagedProduct('product-1', {
      title: 'Updated guide',
      status: PublishStatus.PUBLISHED,
      files,
    });

    expect(prisma.product.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          title: 'Updated guide',
          status: PublishStatus.PUBLISHED,
          deletedAt: null,
          files: { deleteMany: {}, create: files },
        }),
      }),
    );
  });
});
