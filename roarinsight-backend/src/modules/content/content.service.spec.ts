import { PrismaService } from '../../database/prisma.service';
import { ContentService } from './content.service';

describe('ContentService service offering management', () => {
  const prisma = {
    article: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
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

  it('prevents an author from updating another author article', async () => {
    prisma.article.findUnique.mockResolvedValue({
      id: 'article-1',
      authorId: 'author-2',
      status: 'DRAFT',
      deletedAt: null,
    });

    await expect(
      service.updateAuthorArticle('article-1', 'author-1', { title: 'Edited' }),
    ).rejects.toThrow('You can only edit your own articles.');

    expect(prisma.article.update).not.toHaveBeenCalled();
  });
});
