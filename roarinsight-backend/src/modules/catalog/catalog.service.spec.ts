import { Currency, PricingModel } from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  const mockPrisma = {
    solutionPackage: {
      findUnique: jest.fn(),
    },
    catalogFeature: {
      findMany: jest.fn(),
    },
    solutionAddon: {
      findMany: jest.fn(),
    },
    professionalServiceItem: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new CatalogService(mockPrisma as unknown as PrismaService);
  });

  it('separates one-time and monthly totals in NGN and USD', async () => {
    mockPrisma.solutionPackage.findUnique.mockResolvedValue({
      id: 'pkg-1',
      name: 'Starter',
      priceNgn: 1500000,
      priceUsd: 1050,
      isStartingPrice: false,
      isCustomQuote: false,
      solutionTemplate: { name: 'Hotel Management System' },
    });

    mockPrisma.catalogFeature.findMany.mockResolvedValue([
      {
        id: 'feat-1',
        name: 'Maintenance & Support',
        priceNgn: 100000,
        priceUsd: 70,
        pricingModel: PricingModel.MONTHLY,
        isStartingPrice: true,
      },
      {
        id: 'feat-2',
        name: 'Custom Landing Page',
        priceNgn: 100000,
        priceUsd: 70,
        pricingModel: PricingModel.ONE_TIME,
        isStartingPrice: true,
      },
    ]);

    const resultNgn = await service.buildConfigurationLines({
      currency: Currency.NGN,
      packageId: 'pkg-1',
      features: [
        { featureId: 'feat-1', quantity: 1 },
        { featureId: 'feat-2', quantity: 2 },
      ],
    });

    expect(resultNgn.estimatedOneTimeTotal).toBe(1700000);
    expect(resultNgn.estimatedMonthlyTotal).toBe(100000);
    expect(resultNgn.hasCustomOrStartingPrice).toBe(true);
    expect(resultNgn.lines).toHaveLength(3);

    const resultUsd = await service.buildConfigurationLines({
      currency: Currency.USD,
      packageId: 'pkg-1',
      features: [
        { featureId: 'feat-1', quantity: 1 },
        { featureId: 'feat-2', quantity: 2 },
      ],
    });

    expect(resultUsd.estimatedOneTimeTotal).toBe(1190);
    expect(resultUsd.estimatedMonthlyTotal).toBe(70);
  });

  it('deactivates priced services without deleting quote history', async () => {
    mockPrisma.professionalServiceItem.findUnique.mockResolvedValue({
      id: 'service-1',
    });
    mockPrisma.professionalServiceItem.update.mockResolvedValue({
      id: 'service-1',
      isActive: false,
    });

    await service.deleteManagedProfessionalService('service-1');

    expect(mockPrisma.professionalServiceItem.update).toHaveBeenCalledWith({
      where: { id: 'service-1' },
      data: { isActive: false },
    });
  });
});
