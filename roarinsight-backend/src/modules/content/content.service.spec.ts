import { PrismaService } from '../../database/prisma.service';
import { ContentService } from './content.service';

describe('ContentService service offering management', () => {
  const prisma = {
    serviceOffering: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  let service: ContentService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ContentService(prisma as unknown as PrismaService);
  });

  it('deactivates service offerings rather than deleting their history', async () => {
    prisma.serviceOffering.findUnique.mockResolvedValue({ id: 'service-1' });
    prisma.serviceOffering.update.mockResolvedValue({
      id: 'service-1',
      isActive: false,
    });

    await service.deleteManagedService('service-1');

    expect(prisma.serviceOffering.update).toHaveBeenCalledWith({
      where: { id: 'service-1' },
      data: { isActive: false },
    });
  });
});
