import { Injectable, NotFoundException } from '@nestjs/common';
import {
  Currency,
  PricingModel,
  QuoteItemType,
} from '../../../generated/prisma/client';
import { PrismaService } from '../../database/prisma.service';
import {
  CreateCatalogFeatureDto,
  CreateProfessionalServiceDto,
  CreateSolutionTemplateDto,
  EstimateConfigurationDto,
  UpdateCatalogFeatureDto,
  UpdateProfessionalServiceDto,
  UpdateSolutionTemplateDto,
} from './dto/catalog.dto';

export interface PricedQuoteLine {
  itemType: QuoteItemType;
  featureId?: string;
  addonId?: string;
  proServiceId?: string;
  title: string;
  pricingModel: PricingModel;
  quantity: number;
  unitPriceNgn: number;
  unitPriceUsd: number;
  isStartingPrice: boolean;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async getFeatureCatalogue(categorySlug?: string, search?: string) {
    return this.prisma.featureCategory.findMany({
      where: categorySlug ? { slug: categorySlug } : undefined,
      orderBy: { sortOrder: 'asc' },
      include: {
        features: {
          where: {
            isActive: true,
            ...(search
              ? {
                  OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { includes: { contains: search, mode: 'insensitive' } },
                  ],
                }
              : {}),
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async listSolutions() {
    return this.prisma.solutionTemplate.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        packages: { orderBy: { sortOrder: 'asc' } },
        addons: { orderBy: { sortOrder: 'asc' } },
      },
    });
  }

  async getSolutionBySlug(slug: string) {
    const solution = await this.prisma.solutionTemplate.findUnique({
      where: { slug },
      include: {
        packages: { orderBy: { sortOrder: 'asc' } },
        addons: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!solution || !solution.isActive) {
      throw new NotFoundException(`Solution "${slug}" not found.`);
    }
    return solution;
  }

  async listProfessionalServices() {
    return this.prisma.professionalServiceItem.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async listManagedProfessionalServices() {
    return this.prisma.professionalServiceItem.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }

  async createManagedProfessionalService(dto: CreateProfessionalServiceDto) {
    return this.prisma.professionalServiceItem.create({ data: dto });
  }

  async updateManagedProfessionalService(
    id: string,
    dto: UpdateProfessionalServiceDto,
  ) {
    const service = await this.prisma.professionalServiceItem.findUnique({
      where: { id },
    });
    if (!service) {
      throw new NotFoundException('Priced service not found.');
    }
    return this.prisma.professionalServiceItem.update({ where: { id }, data: dto });
  }

  async deleteManagedProfessionalService(id: string) {
    const service = await this.prisma.professionalServiceItem.findUnique({
      where: { id },
    });
    if (!service) {
      throw new NotFoundException('Priced service not found.');
    }
    return this.prisma.professionalServiceItem.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async buildConfigurationLines(dto: EstimateConfigurationDto) {
    const lines: PricedQuoteLine[] = [];
    let hasCustomOrStartingPrice = false;

    if (dto.packageId) {
      const pkg = await this.prisma.solutionPackage.findUnique({
        where: { id: dto.packageId },
        include: { solutionTemplate: true },
      });
      if (!pkg) {
        throw new NotFoundException('Selected solution package not found.');
      }
      if (pkg.isCustomQuote || pkg.isStartingPrice) {
        hasCustomOrStartingPrice = true;
      }
      lines.push({
        itemType: QuoteItemType.PACKAGE,
        title: `${pkg.solutionTemplate.name} — ${pkg.name} Package`,
        pricingModel: pkg.isCustomQuote
          ? PricingModel.CUSTOM
          : PricingModel.ONE_TIME,
        quantity: 1,
        unitPriceNgn: pkg.priceNgn ?? 0,
        unitPriceUsd: pkg.priceUsd ?? 0,
        isStartingPrice: pkg.isStartingPrice || pkg.isCustomQuote,
      });
    }

    if (dto.features?.length) {
      const featureIds = dto.features.map((f) => f.featureId);
      const foundFeatures = await this.prisma.catalogFeature.findMany({
        where: { id: { in: featureIds }, isActive: true },
      });
      const featureMap = new Map(foundFeatures.map((f) => [f.id, f]));

      for (const selection of dto.features) {
        const feature = featureMap.get(selection.featureId);
        if (!feature) {
          throw new NotFoundException(
            `Catalog feature ${selection.featureId} not found.`,
          );
        }
        if (
          feature.isStartingPrice ||
          feature.pricingModel === PricingModel.CUSTOM
        ) {
          hasCustomOrStartingPrice = true;
        }
        lines.push({
          itemType: QuoteItemType.FEATURE,
          featureId: feature.id,
          title: feature.name,
          pricingModel: feature.pricingModel,
          quantity: selection.quantity ?? 1,
          unitPriceNgn: feature.priceNgn,
          unitPriceUsd: feature.priceUsd,
          isStartingPrice: feature.isStartingPrice,
        });
      }
    }

    if (dto.addonIds?.length) {
      const addons = await this.prisma.solutionAddon.findMany({
        where: { id: { in: dto.addonIds } },
      });
      if (addons.length !== dto.addonIds.length) {
        throw new NotFoundException('One or more selected add-ons not found.');
      }
      for (const addon of addons) {
        if (
          addon.isStartingPrice ||
          addon.pricingModel === PricingModel.CUSTOM
        ) {
          hasCustomOrStartingPrice = true;
        }
        lines.push({
          itemType: QuoteItemType.ADDON,
          addonId: addon.id,
          title: addon.name,
          pricingModel: addon.pricingModel,
          quantity: 1,
          unitPriceNgn: addon.priceNgn,
          unitPriceUsd: addon.priceUsd,
          isStartingPrice: addon.isStartingPrice,
        });
      }
    }

    if (dto.proServiceIds?.length) {
      const services = await this.prisma.professionalServiceItem.findMany({
        where: { id: { in: dto.proServiceIds }, isActive: true },
      });
      if (services.length !== dto.proServiceIds.length) {
        throw new NotFoundException(
          'One or more professional services not found.',
        );
      }
      for (const svc of services) {
        if (svc.isStartingPrice || svc.pricingModel === PricingModel.CUSTOM) {
          hasCustomOrStartingPrice = true;
        }
        lines.push({
          itemType: QuoteItemType.PRO_SERVICE,
          proServiceId: svc.id,
          title: svc.name,
          pricingModel: svc.pricingModel,
          quantity: 1,
          unitPriceNgn: svc.priceNgn,
          unitPriceUsd: svc.priceUsd,
          isStartingPrice: svc.isStartingPrice,
        });
      }
    }

    const currency = dto.currency ?? Currency.NGN;
    let estimatedOneTimeTotal = 0;
    let estimatedMonthlyTotal = 0;

    for (const line of lines) {
      const unitAmount =
        currency === Currency.USD ? line.unitPriceUsd : line.unitPriceNgn;
      const lineTotal = unitAmount * line.quantity;
      if (line.pricingModel === PricingModel.MONTHLY) {
        estimatedMonthlyTotal += lineTotal;
      } else {
        estimatedOneTimeTotal += lineTotal;
      }
    }

    return {
      currency,
      lines,
      estimatedOneTimeTotal,
      estimatedMonthlyTotal,
      hasCustomOrStartingPrice,
      commercialNote:
        'Indicative starting estimate only. Final quotation depends on scope, integrations, infrastructure, data, security, and deployment requirements.',
    };
  }

  async createFeature(dto: CreateCatalogFeatureDto) {
    return this.prisma.catalogFeature.create({
      data: {
        categoryId: dto.categoryId,
        slug: dto.slug,
        name: dto.name,
        priceNgn: dto.priceNgn,
        priceUsd: dto.priceUsd,
        pricingModel: dto.pricingModel ?? PricingModel.ONE_TIME,
        isStartingPrice: dto.isStartingPrice ?? false,
        billingUnit: dto.billingUnit,
        includes: dto.includes,
        description: dto.description,
      },
    });
  }

  async listManagedFeatures() {
    const [categories, features] = await Promise.all([
      this.prisma.featureCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
      this.prisma.catalogFeature.findMany({
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
    ]);
    return { categories, features };
  }

  async updateFeature(id: string, dto: UpdateCatalogFeatureDto) {
    const existing = await this.prisma.catalogFeature.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Feature not found.');
    return this.prisma.catalogFeature.update({ where: { id }, data: dto });
  }

  async deleteFeature(id: string) {
    const existing = await this.prisma.catalogFeature.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Feature not found.');
    return this.prisma.catalogFeature.update({
      where: { id },
      data: { isActive: false },
    });
  }

  async listManagedSolutions() {
    return this.prisma.solutionTemplate.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        packages: { orderBy: { sortOrder: 'asc' } },
        addons: { orderBy: { sortOrder: 'asc' } },
      },
    });
  }

  async createManagedSolution(dto: CreateSolutionTemplateDto) {
    return this.prisma.solutionTemplate.create({
      data: {
        code: dto.code,
        slug: dto.slug,
        name: dto.name,
        tagline: dto.tagline,
        description: dto.description,
        coreFeatures: dto.coreFeatures,
        notes: dto.notes,
        isActive: dto.isActive ?? true,
        sortOrder: dto.sortOrder ?? 0,
      },
    });
  }

  async updateManagedSolution(id: string, dto: UpdateSolutionTemplateDto) {
    const existing = await this.prisma.solutionTemplate.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Solution template not found.');
    return this.prisma.solutionTemplate.update({
      where: { id },
      data: dto,
    });
  }

  async deleteManagedSolution(id: string) {
    const existing = await this.prisma.solutionTemplate.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Solution template not found.');
    return this.prisma.solutionTemplate.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
