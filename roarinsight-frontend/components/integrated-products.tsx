"use client";

import Link from "next/link";
import {
  getIntegratedProduct,
  integratedProducts,
  type IntegratedProduct,
} from "@/lib/product-integrations";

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
          <Link
            className={compact ? "portal-inline-link" : "commerce-button"}
            href={product.href}
          >
            {product.status === "coming_soon" ? "View roadmap" : "Open"}{" "}
            <span aria-hidden="true">↗</span>
          </Link>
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
        <Link className="commerce-button" href={product.href}>
          Open {product.shortName} <span aria-hidden="true">↗</span>
        </Link>
      ) : (
        <Link className="commerce-link-button" href="/account">
          Return to your account
        </Link>
      )}
    </article>
  );
}
