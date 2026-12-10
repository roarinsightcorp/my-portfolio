"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  getIntegratedProduct,
  integratedProducts,
  type IntegratedProduct,
} from "@/lib/product-integrations";

function ProductLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  if (href.startsWith("http://") || href.startsWith("https://")) {
    return (
      <a
        className={className}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  }

  return (
    <Link className={className} href={href}>
      {children}
    </Link>
  );
}

function statusLabel(status: IntegratedProduct["status"]) {
  if (status === "live") return "Live";
  if (status === "integrated") return "Available";
  return "In development";
}

export function IntegratedProductGrid({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <div className={compact ? "portal-tools-grid" : "products-grid"}>
      {integratedProducts.map((product) => (
        <article
          className={compact ? "portal-tool-card" : "product-tool-card"}
          key={product.slug}
        >
          <div className="product-tool-topline">
            <span>{product.shortName}</span>
            <b
              className={`product-status product-status-${product.status}`}
            >
              {statusLabel(product.status)}
            </b>
          </div>
          <h2>{product.name}</h2>
          <p>{product.description}</p>
          {!compact && (
            <>
              <span className="product-audience">{product.audience}</span>
              <ul>
                {product.capabilities.map((capability) => (
                  <li key={capability}>{capability}</li>
                ))}
              </ul>
            </>
          )}
          <ProductLink
            className={compact ? "portal-inline-link" : "commerce-button"}
            href={product.href}
          >
            {product.status === "coming_soon" ? "View roadmap" : "Open"}{" "}
            <span aria-hidden="true">↗</span>
          </ProductLink>
        </article>
      ))}
    </div>
  );
}

export function IntegratedProductDetail({ slug }: { slug: string }) {
  const product = getIntegratedProduct(slug);
  if (!product) return null;

  return (
    <article className="product-detail-card">
      <span className={`product-status product-status-${product.status}`}>
        {statusLabel(product.status)}
      </span>
      <p className="commerce-eyebrow">ROARINSIGHT PRODUCT</p>
      <h1>{product.name}</h1>
      <p>{product.description}</p>
      <span className="product-audience">{product.audience}</span>
      <ul>
        {product.capabilities.map((capability) => (
          <li key={capability}>{capability}</li>
        ))}
      </ul>
      {product.status !== "coming_soon" ? (
        <ProductLink className="commerce-button" href={product.href}>
          Open {product.shortName} <span aria-hidden="true">↗</span>
        </ProductLink>
      ) : (
        <Link className="commerce-link-button" href="/account">
          Return to your account
        </Link>
      )}
    </article>
  );
}
