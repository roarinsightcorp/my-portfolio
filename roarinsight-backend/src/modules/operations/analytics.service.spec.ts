import { AnalyticsService } from './analytics.service';

describe('AnalyticsService catalog intelligence', () => {
  const prisma = {
    product: { findMany: jest.fn() },
    serviceOffering: { findMany: jest.fn() },
    professionalServiceItem: { findMany: jest.fn() },
    course: { findMany: jest.fn() },
    order: { findMany: jest.fn() },
    analyticsEvent: { findMany: jest.fn() },
  };
  let service: AnalyticsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AnalyticsService(prisma as never);
  });

  it('attributes paid revenue and engagement events, then correlates shared viewers', async () => {
    prisma.product.findMany.mockResolvedValue([
      { id: 'product-1', title: 'Workflow Kit', slug: 'workflow-kit', status: 'PUBLISHED' },
    ]);
    prisma.serviceOffering.findMany.mockResolvedValue([
      { id: 'service-1', title: 'Automation', slug: 'automation', isActive: true },
    ]);
    prisma.professionalServiceItem.findMany.mockResolvedValue([
      { id: 'priced-service-1', name: 'Implementation', slug: 'implementation', isActive: true },
    ]);
    prisma.course.findMany.mockResolvedValue([
      { id: 'course-1', title: 'Automation 101', slug: 'automation-101', status: 'PUBLISHED' },
    ]);
    prisma.order.findMany.mockResolvedValue([
      {
        currency: 'NGN',
        total: 200,
        items: [
          { productId: 'product-1', courseId: null, quantity: 1, total: 100 },
        ],
        quote: {
          items: [
            {
              proServiceId: 'priced-service-1',
              quantity: 1,
              unitPriceNgn: 100,
              unitPriceUsd: 1,
            },
            {
              proServiceId: null,
              quantity: 1,
              unitPriceNgn: 100,
              unitPriceUsd: 1,
            },
          ],
        },
      },
      {
        currency: 'USD',
        total: 50,
        items: [
          { productId: null, courseId: 'course-1', quantity: 1, total: 50 },
        ],
        quote: null,
      },
    ]);
    const now = new Date();
    prisma.analyticsEvent.findMany.mockResolvedValue([
      {
        entityId: 'product-1',
        eventType: 'PRODUCT_VIEW',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'product-1',
        eventType: 'REFERRAL_VISIT',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'product-1',
        eventType: 'REVIEW_SUBMITTED',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'course-1',
        eventType: 'COURSE_VIEW',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'course-1',
        eventType: 'RECOMMENDATION_CLICKED',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'course-1',
        eventType: 'CITATION_CLICKED',
        sessionId: 'visitor-1',
        createdAt: now,
      },
      {
        entityId: 'course-1',
        eventType: 'CHAT_OPENED',
        sessionId: 'visitor-1',
        createdAt: now,
      },
    ]);

    const result = await service.getCatalogBusinessIntelligence();
    const product = result.offerings.find((item) => item.id === 'product-1');
    const pricedService = result.offerings.find(
      (item) => item.id === 'priced-service-1',
    );
    const course = result.offerings.find((item) => item.id === 'course-1');

    expect(product).toMatchObject({
      revenue: { NGN: 100, USD: 0 },
      unitsSold: 1,
      views: 1,
      referrals: 1,
      reviews: 1,
      uniqueViewers: 1,
    });
    expect(pricedService).toMatchObject({
      revenue: { NGN: 100, USD: 0 },
      unitsSold: 1,
    });
    expect(course).toMatchObject({
      revenue: { NGN: 0, USD: 50 },
      unitsSold: 1,
      views: 1,
      recommendations: 1,
      citations: 1,
      chats: 1,
    });
    expect(
      result.correlations.find(
        (pair) =>
          pair.firstId === 'product-1' && pair.secondId === 'course-1',
      ),
    ).toMatchObject({
      sharedSessions: 1,
      audienceOverlap: 1,
      dailyViewsCorrelation: 1,
    });
  });

  it('returns an empty report when the catalog has no offerings', async () => {
    prisma.product.findMany.mockResolvedValue([]);
    prisma.serviceOffering.findMany.mockResolvedValue([]);
    prisma.professionalServiceItem.findMany.mockResolvedValue([]);
    prisma.course.findMany.mockResolvedValue([]);
    prisma.order.findMany.mockResolvedValue([]);

    const result = await service.getCatalogBusinessIntelligence();

    expect(result.offerings).toEqual([]);
    expect(result.correlations).toEqual([]);
    expect(prisma.analyticsEvent.findMany).not.toHaveBeenCalled();
  });
});
