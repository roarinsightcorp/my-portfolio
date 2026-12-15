import { BadRequestException, Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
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
export class AnalyticsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AnalyticsService.name);
  private lastRetentionSweepAt = 0;
  private readonly retentionDays = 365;
  private retentionTimer?: NodeJS.Timeout;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    void this.expireOldEvents();
    this.retentionTimer = setInterval(() => void this.expireOldEvents(), 12 * 60 * 60 * 1000);
    this.retentionTimer.unref();
  }

  onModuleDestroy() {
    if (this.retentionTimer) clearInterval(this.retentionTimer);
  }

  private async expireOldEvents() {
    const now = Date.now();
    if (now - this.lastRetentionSweepAt < 12 * 60 * 60 * 1000) return;
    this.lastRetentionSweepAt = now;
    const expiresBefore = new Date(now - this.retentionDays * 24 * 60 * 60 * 1000);
    try {
      const result = await this.prisma.analyticsEvent.deleteMany({
        where: { createdAt: { lt: expiresBefore } },
      });
      if (result.count > 0) {
        this.logger.log(`Removed ${result.count} analytics events older than ${this.retentionDays} days.`);
      }
    } catch (error) {
      this.logger.warn(`Analytics retention cleanup failed: ${error instanceof Error ? error.message : 'unknown error'}`);
    }
  }

  async trackEvent(input: {
    eventType: string;
    entityType?: string;
    entityId?: string;
    userId?: string;
    sessionId?: string;
    path?: string;
    metadata?: Record<string, unknown>;
  }) {
    await this.expireOldEvents();
    if (input.metadata && Buffer.byteLength(JSON.stringify(input.metadata), 'utf8') > 4096) {
      throw new BadRequestException('Analytics event metadata is too large.');
    }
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
    await this.expireOldEvents();
    const windowDays = [7, 30, 90].includes(days) ? days : 30;
    const windowStart = new Date(Date.now() - windowDays * 24 * 60 * 60 * 1000);
    const events = await this.prisma.analyticsEvent.findMany({
      where: {
        eventType: { in: [
          'PAGE_VIEW', 'LEAD_SUBMITTED', 'QUOTE_SUBMITTED', 'QUOTE_ACCEPTED', 'CART_ITEM_ADDED',
          'CHECKOUT_STARTED', 'COURSE_ENROLLED', 'PAYMENT_COMPLETED', 'CHAT_STARTED',
          'CONTACT_CLICK', 'OUTBOUND_CLICK', 'SITE_SEARCH',
        ] },
        createdAt: { gte: windowStart },
      },
      select: { sessionId: true, path: true, metadata: true, createdAt: true },
      orderBy: { createdAt: 'asc' },
    });
    type TrafficRow = { visits: number; sessions: Set<string> };
    const sources = new Map<string, TrafficRow>();
    const referrers = new Map<string, TrafficRow>();
    const mediums = new Map<string, TrafficRow>();
    const campaigns = new Map<string, TrafficRow>();
    const landingPages = new Map<string, TrafficRow>();
    const pages = new Map<string, TrafficRow>();
    const daily = new Map<string, TrafficRow>();
    const actions = new Map<string, TrafficRow>();
    const conversionsBySource = new Map<string, { leads: number; quotes: number; quoteAcceptances: number; enrollments: number; payments: number; revenueNgn: number; revenueUsd: number; sessions: Set<string> }>();
    const journeyBySession = new Map<string, { productView: boolean; cart: boolean; shopCheckout: boolean; shopPayment: boolean; courseView: boolean; courseCheckout: boolean; courseEnrolled: boolean; coursePayment: boolean; invoiceView: boolean; invoiceCheckout: boolean; invoicePayment: boolean; lead: boolean; quote: boolean; quoteAccepted: boolean }>();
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
      if (metadata.analyticsConsent !== 'accepted') continue;
      const value = (key: string, fallback: string) => typeof metadata[key] === 'string' ? metadata[key] as string : fallback;
      const session = event.sessionId ?? undefined;
      const journey = session ? journeyBySession.get(session) ?? { productView: false, cart: false, shopCheckout: false, shopPayment: false, courseView: false, courseCheckout: false, courseEnrolled: false, coursePayment: false, invoiceView: false, invoiceCheckout: false, invoicePayment: false, lead: false, quote: false, quoteAccepted: false } : null;
      if (journey && session) journeyBySession.set(session, journey);
      if (event.eventType !== 'PAGE_VIEW') {
        add(actions, event.eventType, session);
        const conversion = ['LEAD_SUBMITTED', 'QUOTE_SUBMITTED', 'QUOTE_ACCEPTED', 'COURSE_ENROLLED', 'PAYMENT_COMPLETED'].includes(event.eventType);
        if (conversion) {
          const source = value('source', 'unknown');
          const row = conversionsBySource.get(source) ?? { leads: 0, quotes: 0, quoteAcceptances: 0, enrollments: 0, payments: 0, revenueNgn: 0, revenueUsd: 0, sessions: new Set<string>() };
          if (event.eventType === 'LEAD_SUBMITTED') row.leads += 1;
          if (event.eventType === 'QUOTE_SUBMITTED') row.quotes += 1;
          if (event.eventType === 'QUOTE_ACCEPTED') row.quoteAcceptances += 1;
          if (event.eventType === 'COURSE_ENROLLED') row.enrollments += 1;
          if (event.eventType === 'PAYMENT_COMPLETED') {
            row.payments += 1;
            const amount = typeof metadata.amount === 'number' && Number.isFinite(metadata.amount) ? metadata.amount : 0;
            if (metadata.currency === 'NGN') row.revenueNgn += amount;
            if (metadata.currency === 'USD') row.revenueUsd += amount;
          }
          if (session) row.sessions.add(session);
          conversionsBySource.set(source, row);
        }
        if (journey) {
          if (event.eventType === 'CART_ITEM_ADDED') journey.cart = true;
          if (event.eventType === 'CHECKOUT_STARTED' && metadata.productType === 'shop') journey.shopCheckout = true;
          if (event.eventType === 'CHECKOUT_STARTED' && metadata.productType === 'course') journey.courseCheckout = true;
          if (event.eventType === 'CHECKOUT_STARTED' && metadata.productType === 'invoice') journey.invoiceCheckout = true;
          if (event.eventType === 'COURSE_ENROLLED') journey.courseEnrolled = true;
          if (event.eventType === 'PAYMENT_COMPLETED') {
            if (journey.shopCheckout) journey.shopPayment = true;
            if (journey.courseCheckout) journey.coursePayment = true;
            if (journey.invoiceCheckout) journey.invoicePayment = true;
          }
          if (event.eventType === 'LEAD_SUBMITTED') journey.lead = true;
          if (event.eventType === 'QUOTE_SUBMITTED') journey.quote = true;
          if (event.eventType === 'QUOTE_ACCEPTED' && journey.quote) journey.quoteAccepted = true;
        }
        continue;
      }
      if (journey && (event.path?.startsWith('/products/') || event.path === '/shop')) journey.productView = true;
      if (journey && event.path?.startsWith('/academy/')) journey.courseView = true;
      if (journey && event.path?.startsWith('/pay/')) journey.invoiceView = true;
      if (session) sessions.add(session);
      add(sources, value('source', 'unknown'), session);
      const referrerDomain = value('sourceDomain', '');
      if (referrerDomain) add(referrers, referrerDomain, session);
      add(mediums, value('medium', '(none)'), session);
      add(campaigns, value('campaign', '(not set)'), session);
      add(landingPages, value('landingPage', event.path ?? '/'), session);
      add(pages, event.path ?? '/', session);
      add(daily, event.createdAt.toISOString().slice(0, 10), session);
    }
    const firstDay = new Date();
    firstDay.setUTCHours(0, 0, 0, 0);
    firstDay.setUTCDate(firstDay.getUTCDate() - (windowDays - 1));
    for (let index = 0; index < windowDays; index += 1) {
      const day = new Date(firstDay);
      day.setUTCDate(day.getUTCDate() + index);
      const key = day.toISOString().slice(0, 10);
      if (!daily.has(key)) daily.set(key, { visits: 0, sessions: new Set<string>() });
    }
    const rows = (map: Map<string, TrafficRow>) => [...map.entries()]
      .map(([name, row]) => ({ name, visits: row.visits, visitors: row.sessions.size }))
      .sort((a, b) => b.visits - a.visits);
    return {
      windowDays, generatedAt: new Date().toISOString(), pageViews: daily.size ? [...daily.values()].reduce((sum, row) => sum + row.visits, 0) : 0,
      uniqueVisitors: sessions.size, sources: rows(sources), referrers: rows(referrers), mediums: rows(mediums),
      campaigns: rows(campaigns).slice(0, 20), landingPages: rows(landingPages).slice(0, 20),
      pages: rows(pages).slice(0, 20), daily: rows(daily).sort((a, b) => a.name.localeCompare(b.name)),
      actions: rows(actions),
      conversionsBySource: [...conversionsBySource.entries()].map(([source, row]) => ({ source, leads: row.leads, quotes: row.quotes, quoteAcceptances: row.quoteAcceptances, enrollments: row.enrollments, payments: row.payments, revenue: { NGN: row.revenueNgn, USD: row.revenueUsd }, conversions: row.leads + row.quotes + row.quoteAcceptances + row.enrollments + row.payments, convertingVisitors: row.sessions.size })).sort((a, b) => b.conversions - a.conversions),
      funnels: [
        { name: 'Product purchase', steps: [
          { name: 'Product views', visitors: [...journeyBySession.values()].filter((row) => row.productView).length },
          { name: 'Added to cart', visitors: [...journeyBySession.values()].filter((row) => row.productView && row.cart).length },
          { name: 'Checkout started', visitors: [...journeyBySession.values()].filter((row) => row.productView && row.cart && row.shopCheckout).length },
          { name: 'Payment completed', visitors: [...journeyBySession.values()].filter((row) => row.productView && row.cart && row.shopCheckout && row.shopPayment).length },
        ] },
        { name: 'Course enrollment', steps: [
          { name: 'Course views', visitors: [...journeyBySession.values()].filter((row) => row.courseView).length },
          { name: 'Checkout or enrollment', visitors: [...journeyBySession.values()].filter((row) => row.courseView && (row.courseCheckout || row.courseEnrolled)).length },
          { name: 'Paid checkout completed', visitors: [...journeyBySession.values()].filter((row) => row.courseView && row.courseCheckout && row.coursePayment).length },
        ] },
        { name: 'Invoice payment', steps: [
          { name: 'Payment link views', visitors: [...journeyBySession.values()].filter((row) => row.invoiceView).length },
          { name: 'Checkout started', visitors: [...journeyBySession.values()].filter((row) => row.invoiceView && row.invoiceCheckout).length },
          { name: 'Payment completed', visitors: [...journeyBySession.values()].filter((row) => row.invoiceView && row.invoiceCheckout && row.invoicePayment).length },
        ] },
        { name: 'Service inquiry', steps: [
          { name: 'Inquiry or quote request', visitors: [...journeyBySession.values()].filter((row) => row.lead || row.quote).length },
          { name: 'Quote submitted', visitors: [...journeyBySession.values()].filter((row) => row.quote).length },
          { name: 'Quote accepted', visitors: [...journeyBySession.values()].filter((row) => row.quote && row.quoteAccepted).length },
        ] },
      ],
      trackingNote: 'First-party events are recorded only after opt-in and contain action and attribution fields, not form contents. Microsoft Clarity is also enabled only after opt-in; simple automated crawler user agents are ignored. Attribution uses the first campaign or external referrer in the browser session. Analytics events are automatically deleted after 365 days; dashboard reports are available for up to 90 days.',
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
