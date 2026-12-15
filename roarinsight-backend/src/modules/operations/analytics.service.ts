import { Injectable } from '@nestjs/common';
import { PaymentStatus } from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';

type OfferingKind = 'PRODUCT' | 'SERVICE' | 'PRICED_SERVICE' | 'COURSE';

type OfferingMetrics = {
  id: string;
  kind: OfferingKind;
  title: string;
  slug: string;
  status: string;
  revenue: { NGN: number; USD: number };
  unitsSold: number;
  views: number;
  referrals: number;
  recommendations: number;
  citations: number;
  chats: number;
  reviews: number;
  uniqueViewers: number;
};

const viewEvents = new Set([
  'VIEW',
  'PAGE_VIEW',
  'PRODUCT_VIEW',
  'SERVICE_VIEW',
  'COURSE_VIEW',
  'PRODUCT_IMPRESSION',
  'SERVICE_IMPRESSION',
  'COURSE_IMPRESSION',
]);
const referralEvents = new Set([
  'REFERRAL',
  'REFERRAL_VISIT',
  'REFERRAL_CLICK',
  'REFERRAL_CLICKED',
]);
const recommendationEvents = new Set([
  'RECOMMENDATION',
  'RECOMMENDATION_CLICK',
  'RECOMMENDATION_CLICKED',
]);
const citationEvents = new Set([
  'CITATION',
  'CITATION_CLICK',
  'CITATION_CLICKED',
]);
const chatEvents = new Set([
  'CHAT',
  'CHAT_STARTED',
  'CHAT_OPENED',
  'CHAT_MESSAGE',
]);
const reviewEvents = new Set([
  'REVIEW',
  'REVIEW_CREATED',
  'REVIEW_SUBMITTED',
]);

function pearsonCorrelation(left: number[], right: number[]): number | null {
  if (left.length !== right.length || left.length < 2) return null;
  const leftMean = left.reduce((sum, value) => sum + value, 0) / left.length;
  const rightMean = right.reduce((sum, value) => sum + value, 0) / right.length;
  let numerator = 0;
  let leftVariance = 0;
  let rightVariance = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftDelta = left[index] - leftMean;
    const rightDelta = right[index] - rightMean;
    numerator += leftDelta * rightDelta;
    leftVariance += leftDelta * leftDelta;
    rightVariance += rightDelta * rightDelta;
  }
  const denominator = Math.sqrt(leftVariance * rightVariance);
  return denominator === 0
    ? null
    : Number((numerator / denominator).toFixed(3));
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async trackEvent(input: {
    eventType: string;
    entityType?: string;
    entityId?: string;
    userId?: string;
    sessionId?: string;
    path?: string;
    metadata?: Record<string, unknown>;
  }) {
    return this.prisma.analyticsEvent.create({
      data: {
        eventType: input.eventType,
        entityType: input.entityType,
        entityId: input.entityId,
        userId: input.userId,
        sessionId: input.sessionId,
        path: input.path,
        metadata: input.metadata as object | undefined,
      },
    });
  }

  async getExecutiveSummary() {
    const [
      usersCount,
      inquiriesCount,
      quotesCount,
      ordersCount,
      coursesCount,
      enrollmentsCount,
      articlesCount,
      successfulPaymentsNgn,
      successfulPaymentsUsd,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.contactInquiry.count(),
      this.prisma.solutionQuote.count(),
      this.prisma.order.count(),
      this.prisma.course.count({ where: { deletedAt: null } }),
      this.prisma.enrollment.count(),
      this.prisma.article.count({ where: { deletedAt: null } }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS, currency: 'NGN' },
        _sum: { amount: true },
        _count: true,
      }),
      this.prisma.payment.aggregate({
        where: { status: PaymentStatus.SUCCESS, currency: 'USD' },
        _sum: { amount: true },
        _count: true,
      }),
    ]);

    return {
      totals: {
        users: usersCount,
        inquiries: inquiriesCount,
        quotes: quotesCount,
        orders: ordersCount,
        courses: coursesCount,
        enrollments: enrollmentsCount,
        articles: articlesCount,
      },
      revenue: {
        NGN: {
          totalAmount: successfulPaymentsNgn._sum.amount ?? 0,
          transactions: successfulPaymentsNgn._count,
        },
        USD: {
          totalAmount: successfulPaymentsUsd._sum.amount ?? 0,
          transactions: successfulPaymentsUsd._count,
        },
      },
    };
  }

  async getTrafficBusinessIntelligence(days = 30) {
    const windowDays = [7, 30, 90].includes(days) ? days : 30;
    const windowStart = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    const events = await this.prisma.analyticsEvent.findMany({
      where: { eventType: 'PAGE_VIEW', createdAt: { gte: windowStart } },
      select: { sessionId: true, path: true, metadata: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    type TrafficRow = { visits: number; sessions: Set<string> };
    const sources = new Map<string, TrafficRow>();
    const mediums = new Map<string, TrafficRow>();
    const campaigns = new Map<string, TrafficRow>();
    const landingPages = new Map<string, TrafficRow>();
    const pages = new Map<string, TrafficRow>();
    const daily = new Map<string, TrafficRow>();
    const sessions = new Set<string>();
    const add = (map: Map<string, TrafficRow>, key: string, sessionId?: string | null) => {
      const row = map.get(key) ?? { visits: 0, sessions: new Set<string>() };
      row.visits += 1;
      if (sessionId) row.sessions.add(sessionId);
      map.set(key, row);
    };
    for (const event of events) {
      const metadata = event.metadata && typeof event.metadata === 'object' && !Array.isArray(event.metadata)
        ? event.metadata as Record<string, unknown> : {};
      const value = (key: string, fallback: string) => typeof metadata[key] === 'string' ? metadata[key] as string : fallback;
      const session = event.sessionId ?? undefined;
      if (session) sessions.add(session);
      add(sources, value('source', 'unknown'), session);
      add(mediums, value('medium', '(none)'), session);
      add(campaigns, value('campaign', '(not set)'), session);
      add(landingPages, value('landingPage', event.path ?? '/'), session);
      add(pages, event.path ?? '/', session);
      add(daily, event.createdAt.toISOString().slice(0, 10), session);
    }
    const rows = (map: Map<string, TrafficRow>) => [...map.entries()]
      .map(([name, row]) => ({ name, visits: row.visits, visitors: row.sessions.size }))
      .sort((a, b) => b.visits - a.visits);
    return {
      windowDays, generatedAt: new Date().toISOString(), pageViews: events.length,
      uniqueVisitors: sessions.size, sources: rows(sources), mediums: rows(mediums),
      campaigns: rows(campaigns).slice(0, 20), landingPages: rows(landingPages).slice(0, 20),
      pages: rows(pages).slice(0, 20), daily: rows(daily).sort((a, b) => a.name.localeCompare(b.name)),
      trackingNote: 'Traffic is measured from first-party page views. Source attribution uses campaign parameters or the initial external referrer and is retained for the browser session. Visitors who block JavaScript or storage may be undercounted.',
    };
  }

  async getCatalogBusinessIntelligence() {
    const windowDays = 30;
    const now = new Date();
    const windowStart = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (windowDays - 1),
      ),
    );

    const [products, services, pricedServices, courses, paidOrders] =
      await Promise.all([
        this.prisma.product.findMany({
          select: { id: true, title: true, slug: true, status: true },
        }),
        this.prisma.serviceOffering.findMany({
          select: { id: true, title: true, slug: true, isActive: true },
        }),
        this.prisma.professionalServiceItem.findMany({
          select: { id: true, name: true, slug: true, isActive: true },
        }),
        this.prisma.course.findMany({
          select: { id: true, title: true, slug: true, status: true },
        }),
        this.prisma.order.findMany({
          where: { paymentStatus: PaymentStatus.SUCCESS },
          select: {
            currency: true,
            total: true,
            items: {
              select: {
                productId: true,
                courseId: true,
                quantity: true,
                total: true,
              },
            },
            quote: {
              select: {
                items: {
                  select: {
                    proServiceId: true,
                    quantity: true,
                    unitPriceNgn: true,
                    unitPriceUsd: true,
                  },
                },
              },
            },
          },
        }),
      ]);

    const offerings: OfferingMetrics[] = [
      ...products.map((item) => ({
        id: item.id,
        kind: 'PRODUCT' as const,
        title: item.title,
        slug: item.slug,
        status: item.status,
        revenue: { NGN: 0, USD: 0 },
        unitsSold: 0,
        views: 0,
        referrals: 0,
        recommendations: 0,
        citations: 0,
        chats: 0,
        reviews: 0,
        uniqueViewers: 0,
      })),
      ...services.map((item) => ({
        id: item.id,
        kind: 'SERVICE' as const,
        title: item.title,
        slug: item.slug,
        status: item.isActive ? 'ACTIVE' : 'INACTIVE',
        revenue: { NGN: 0, USD: 0 },
        unitsSold: 0,
        views: 0,
        referrals: 0,
        recommendations: 0,
        citations: 0,
        chats: 0,
        reviews: 0,
        uniqueViewers: 0,
      })),
      ...pricedServices.map((item) => ({
        id: item.id,
        kind: 'PRICED_SERVICE' as const,
        title: item.name,
        slug: item.slug,
        status: item.isActive ? 'ACTIVE' : 'INACTIVE',
        revenue: { NGN: 0, USD: 0 },
        unitsSold: 0,
        views: 0,
        referrals: 0,
        recommendations: 0,
        citations: 0,
        chats: 0,
        reviews: 0,
        uniqueViewers: 0,
      })),
      ...courses.map((item) => ({
        id: item.id,
        kind: 'COURSE' as const,
        title: item.title,
        slug: item.slug,
        status: item.status,
        revenue: { NGN: 0, USD: 0 },
        unitsSold: 0,
        views: 0,
        referrals: 0,
        recommendations: 0,
        citations: 0,
        chats: 0,
        reviews: 0,
        uniqueViewers: 0,
      })),
    ];
    const offeringById = new Map(offerings.map((item) => [item.id, item]));

    for (const order of paidOrders) {
      for (const line of order.items) {
        const offering = offeringById.get(
          line.productId ?? line.courseId ?? '',
        );
        if (
          offering &&
          (offering.kind === 'PRODUCT' || offering.kind === 'COURSE')
        ) {
          offering.revenue[order.currency] += line.total;
          offering.unitsSold += line.quantity;
        }
      }

      const quoteItems = order.quote?.items ?? [];
      const serviceLines = quoteItems.filter((item) => item.proServiceId);
      const quoteTotal = quoteItems.reduce(
        (sum, item) =>
          sum +
          (order.currency === 'USD' ? item.unitPriceUsd : item.unitPriceNgn) *
            item.quantity,
        0,
      );
      if (quoteTotal > 0) {
        for (const line of serviceLines) {
          const offering = offeringById.get(line.proServiceId ?? '');
          if (offering?.kind !== 'PRICED_SERVICE') continue;
          const lineTotal =
            (order.currency === 'USD'
              ? line.unitPriceUsd
              : line.unitPriceNgn) * line.quantity;
          offering.revenue[order.currency] += Math.round(
            (order.total * lineTotal) / quoteTotal,
          );
          offering.unitsSold += line.quantity;
        }
      }
    }

    const sessionsById = new Map<string, Set<string>>();
    const events = offerings.length
      ? await this.prisma.analyticsEvent.findMany({
          where: {
            entityId: { in: offerings.map((item) => item.id) },
            createdAt: { gte: windowStart },
          },
          select: {
            entityId: true,
            eventType: true,
            sessionId: true,
            createdAt: true,
          },
        })
      : [];
    const dailyViewsById = new Map<string, Map<string, number>>();
    const dayKeys = Array.from({ length: windowDays }, (_, index) => {
      const day = new Date(windowStart);
      day.setUTCDate(day.getUTCDate() + index);
      return day.toISOString().slice(0, 10);
    });

    for (const event of events) {
      const offering = offeringById.get(event.entityId ?? '');
      if (!offering) continue;
      const normalizedType = event.eventType
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, '_');
      if (viewEvents.has(normalizedType)) {
        offering.views += 1;
        const day = event.createdAt.toISOString().slice(0, 10);
        const daily = dailyViewsById.get(offering.id) ?? new Map<string, number>();
        daily.set(day, (daily.get(day) ?? 0) + 1);
        dailyViewsById.set(offering.id, daily);
        if (event.sessionId) {
          const sessions = sessionsById.get(offering.id) ?? new Set<string>();
          sessions.add(event.sessionId);
          sessionsById.set(offering.id, sessions);
        }
      }
      if (referralEvents.has(normalizedType)) {
        offering.referrals += 1;
      }
      if (recommendationEvents.has(normalizedType)) {
        offering.recommendations += 1;
      }
      if (citationEvents.has(normalizedType)) {
        offering.citations += 1;
      }
      if (chatEvents.has(normalizedType)) {
        offering.chats += 1;
      }
      if (reviewEvents.has(normalizedType)) {
        offering.reviews += 1;
      }
    }

    for (const offering of offerings) {
      offering.uniqueViewers = sessionsById.get(offering.id)?.size ?? 0;
    }

    const correlations: {
      firstId: string;
      firstKind: OfferingKind;
      firstTitle: string;
      secondId: string;
      secondKind: OfferingKind;
      secondTitle: string;
      sharedSessions: number;
      audienceOverlap: number | null;
      dailyViewsCorrelation: number | null;
    }[] = [];
    for (let leftIndex = 0; leftIndex < offerings.length; leftIndex += 1) {
      const left = offerings[leftIndex];
      const leftSessions = sessionsById.get(left.id) ?? new Set<string>();
      const leftDaily = dailyViewsById.get(left.id);
      for (
        let rightIndex = leftIndex + 1;
        rightIndex < offerings.length;
        rightIndex += 1
      ) {
        const right = offerings[rightIndex];
        const rightSessions = sessionsById.get(right.id) ?? new Set<string>();
        let sharedSessions = 0;
        for (const session of leftSessions) {
          if (rightSessions.has(session)) sharedSessions += 1;
        }
        const unionCount =
          leftSessions.size + rightSessions.size - sharedSessions;
        const rightDaily = dailyViewsById.get(right.id);
        const dailyViewsCorrelation = pearsonCorrelation(
          dayKeys.map((day) => leftDaily?.get(day) ?? 0),
          dayKeys.map((day) => rightDaily?.get(day) ?? 0),
        );
        if (sharedSessions === 0 && dailyViewsCorrelation === null) continue;
        correlations.push({
          firstId: left.id,
          firstKind: left.kind,
          firstTitle: left.title,
          secondId: right.id,
          secondKind: right.kind,
          secondTitle: right.title,
          sharedSessions,
          audienceOverlap:
            unionCount > 0
              ? Number((sharedSessions / unionCount).toFixed(3))
              : null,
          dailyViewsCorrelation,
        });
      }
    }

    correlations.sort(
      (left, right) =>
        right.sharedSessions - left.sharedSessions ||
        (right.audienceOverlap ?? -1) - (left.audienceOverlap ?? -1),
    );

    return {
      windowDays,
      generatedAt: new Date().toISOString(),
      trackedEvents: events.length,
      offerings,
      correlations: correlations.slice(0, 30),
      trackingNote:
        'Event counts begin when tracking is enabled. Correlation describes shared audience or day-to-day view patterns; it does not establish causation.',
    };
  }
}
