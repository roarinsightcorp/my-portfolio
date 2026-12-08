export type Currency = "NGN" | "USD";

export interface CompanyProfile {
  brandName: string;
  tagline: string;
  campaignSlogan: string;
  mission: string;
  shortSummary: string;
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  socialLinks: Record<string, string | null>;
  serviceProcess: { step: string; title: string; summary: string }[];
}

export interface Service {
  id: string;
  slug: string;
  title: string;
  domain: string;
  shortSummary: string;
  description: string;
  deliverables: string[];
  skills: string[];
  evidenceLevel: string;
}

export interface Project {
  slug: string;
  title: string;
  category: string;
  projectStatus: string;
  evidenceLevel: string;
  summary: string;
  architecture?: string | null;
  stack: string[];
}

export interface SolutionPackage {
  id: string;
  name: string;
  positioning: string;
  priceNgn: number | null;
  priceUsd: number | null;
  isStartingPrice: boolean;
  isCustomQuote: boolean;
  pricingNote?: string | null;
}

export interface SolutionAddon {
  id: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  pricingModel: string;
  isStartingPrice: boolean;
  billingLabel?: string | null;
}

export interface Solution {
  id: string;
  code: string;
  slug: string;
  name: string;
  tagline: string;
  description?: string | null;
  coreFeatures: string[];
  notes?: string | null;
  packages: SolutionPackage[];
  addons: SolutionAddon[];
}

export interface CatalogFeature {
  id: string;
  name: string;
  slug: string;
  priceNgn: number;
  priceUsd: number;
  pricingModel: string;
  isStartingPrice: boolean;
  billingUnit?: string | null;
  includes: string;
}

export interface FeatureCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  features: CatalogFeature[];
}

export interface ProfessionalService {
  id: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  isStartingPrice: boolean;
  billingScope: string;
  pricingModel: string;
}

export interface EstimateLine {
  title: string;
  pricingModel: string;
  quantity: number;
  unitPriceNgn: number;
  unitPriceUsd: number;
  isStartingPrice: boolean;
}

export interface Estimate {
  currency: Currency;
  lines: EstimateLine[];
  estimatedOneTimeTotal: number;
  estimatedMonthlyTotal: number;
  hasCustomOrStartingPrice: boolean;
  commercialNote: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_ROARINSIGHT_API_URL?.replace(/\/+$/, "") ??
  "http://localhost:3000/api/v1";

export async function apiRequest<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: init?.signal
        ? AbortSignal.any([init.signal, AbortSignal.timeout(8_000)])
        : AbortSignal.timeout(8_000),
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  } catch {
    throw new Error(
      "The RoarInsight API could not be reached. Check the API URL and try again.",
    );
  }

  if (!response.ok) {
    const message = await response.text();
    throw new Error(
      message || `The API returned an error (${response.status}).`,
    );
  }

  return response.json() as Promise<T>;
}

export function formatPrice(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatPricingModel(model: string): string {
  return model
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}
