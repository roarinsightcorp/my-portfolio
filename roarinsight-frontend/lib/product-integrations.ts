export type IntegratedProductStatus =
  | "live"
  | "integrated"
  | "coming_soon";

export type IntegratedProduct = {
  slug: string;
  name: string;
  shortName: string;
  description: string;
  status: IntegratedProductStatus;
  href: string;
  audience: string;
  capabilities: readonly string[];
};

function configuredFrontendUrl(variable: string, value: string | undefined) {
  if (!value) return undefined;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${variable} must be a valid HTTP or HTTPS URL.`);
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${variable} must use HTTP or HTTPS.`);
  }

  return url.toString().replace(/\/$/, "");
}

const luxLetUrl = configuredFrontendUrl(
  "NEXT_PUBLIC_LUX_LET_URL",
  process.env.NEXT_PUBLIC_LUX_LET_URL,
);
const gbyteCommerceUrl = configuredFrontendUrl(
  "NEXT_PUBLIC_GBYTE_COMMERCE_URL",
  process.env.NEXT_PUBLIC_GBYTE_COMMERCE_URL,
);

export const integratedProducts: readonly IntegratedProduct[] = [
  {
    slug: "paytrain",
    name: "PayTrain",
    shortName: "Payments",
    description:
      "A central view of approved quotes, outstanding balances, invoices, and verified payment activity.",
    status: "integrated",
    href: "/account/commerce",
    audience: "Customers with approved quotes or outstanding balances",
    capabilities: [
      "Invoice balances",
      "Payment history",
      "One-off and 3/6/12-month plans",
      "Paystack, Flutterwave, OPay, and PayPal checkout",
    ],
  },
  {
    slug: "leadsrein",
    name: "LeadsRein",
    shortName: "Lead intelligence",
    description:
      "Decision-maker discovery and outreach intelligence for job seekers, freelancers, agencies, and teams.",
    status: "coming_soon",
    href: "/products/leadsrein",
    audience: "Job seekers, freelancers, agencies, and teams",
    capabilities: [
      "Prospect intelligence",
      "Verified decision-makers",
      "Review-first outreach",
    ],
  },
  {
    slug: "lux-let",
    name: "Lux-let",
    shortName: "Event stays",
    description:
      "Discover and manage short stays near the regions where RoarInsight events and training programmes are hosted.",
    status: luxLetUrl ? "live" : "coming_soon",
    href: luxLetUrl ?? "/products/lux-let",
    audience: "Event guests and programme participants",
    capabilities: [
      "Regional availability",
      "Event-area stays",
      "One-off booking checkout",
    ],
  },
  {
    slug: "gbyte-commerce",
    name: "Gbyte Commerce",
    shortName: "Digital marketplace",
    description:
      "A future marketplace for scripts, tools, architecture, design assets, and technology resources.",
    status: gbyteCommerceUrl ? "live" : "integrated",
    href: gbyteCommerceUrl ?? "/shop",
    audience: "Customers buying digital technology resources",
    capabilities: [
      "Digital product catalogue",
      "Secure downloads",
      "One-off purchase checkout",
    ],
  },
] as const;

export function getIntegratedProduct(slug: string) {
  return integratedProducts.find((product) => product.slug === slug);
}
