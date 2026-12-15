"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiRequest, Currency, formatPrice } from "@/lib/api";
import { CatalogViewTracker } from "@/components/catalog-view-tracker";
import { trackAnalyticsAction } from "@/lib/analytics";
import {
  CustomerApiError,
  customerRequest,
  initializeInvoicePayment,
} from "@/lib/customer-api";

type Product = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  productType: string;
  priceNgn: number;
  priceUsd: number;
  salePriceNgn?: number | null;
  salePriceUsd?: number | null;
  thumbnail?: string | null;
  category?: { name: string } | null;
};

type Cart = {
  items: { productId: string; quantity: number; product: Product }[];
};

function price(product: Product, currency: Currency) {
  const normal = currency === "NGN" ? product.priceNgn : product.priceUsd;
  const sale = currency === "NGN" ? product.salePriceNgn : product.salePriceUsd;
  return sale ?? normal;
}

function StoreHeader() {
  return (
    <header className="commerce-header">
      <Link href="/" className="commerce-brand">RoarInsight<span>COMMERCE</span></Link>
      <nav aria-label="Commerce navigation">
        <Link href="/">Home</Link>
        <Link href="/shop">Digital shop</Link>
        <Link href="/academy">Academy</Link>
        <Link href="/cart">Cart</Link>
        <Link href="/account">Account</Link>
      </nav>
    </header>
  );
}

function CommerceFrame({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <main className="commerce-page">
      <StoreHeader />
      <section className="commerce-shell">
        <p className="commerce-eyebrow">{eyebrow}</p>
        <h1 className="commerce-title">{title}</h1>
        {children}
      </section>
    </main>
  );
}

function AddToCartButton({ productId }: { productId: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  async function add() {
    setBusy(true);
    setMessage("");
    setNeedsSignIn(false);
    try {
      await customerRequest<Cart>("commerce/cart/items", {
        method: "POST",
        body: JSON.stringify({ productId, quantity: 1 }),
      });
      trackAnalyticsAction("CART_ITEM_ADDED", { productId });
      setMessage("Added to your cart.");
    } catch (error) {
      if (error instanceof CustomerApiError && error.status === 401) {
        setNeedsSignIn(true);
      }
      setMessage(error instanceof Error ? error.message : "Could not add this item.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="commerce-action-wrap">
      <button className="commerce-button" type="button" onClick={() => void add()} disabled={busy}>
        {busy ? "Adding…" : "Add to cart"}
      </button>
      {message && (
        <p className={needsSignIn ? "commerce-error" : "commerce-message"} role={needsSignIn ? "alert" : "status"}>
          {message} {needsSignIn && <Link href="/login">Sign in</Link>}
        </p>
      )}
    </div>
  );
}

export function ProductCatalog() {
  const [products, setProducts] = useState<Product[]>([]);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Product[]>("/commerce/products")
      .then((result) => {
        if (active) setProducts(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Products could not load.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return term
      ? products.filter((product) =>
          `${product.title} ${product.shortDescription} ${product.category?.name ?? ""}`
            .toLowerCase()
            .includes(term),
        )
      : products;
  }, [products, search]);

  useEffect(() => {
    const term = search.trim();
    if (term.length < 2) return;
    const timeout = window.setTimeout(() => {
      trackAnalyticsAction("SITE_SEARCH", { surface: "digital_products", resultCount: filtered.length });
    }, 700);
    return () => window.clearTimeout(timeout);
  }, [filtered.length, search]);

  return (
    <CommerceFrame eyebrow="TOOLS FOR YOUR NEXT BUILD" title="Digital products. Ready when you are.">
      <div className="commerce-toolbar">
        <label className="commerce-search">
          <span className="sr-only">Search digital products</span>
          <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" />
        </label>
        <div className="commerce-currency" aria-label="Price currency">
          {(["NGN", "USD"] as Currency[]).map((value) => (
            <button type="button" key={value} className={currency === value ? "selected" : ""} onClick={() => setCurrency(value)}>
              {value}
            </button>
          ))}
        </div>
        <Link className="commerce-text-link" href="/cart">View cart ↗</Link>
      </div>
      {error && <p className="commerce-error" role="alert">{error}</p>}
      {loading ? (
        <div className="commerce-empty">Loading published products…</div>
      ) : filtered.length ? (
        <div className="commerce-product-grid">
          {filtered.map((product) => (
            <article className="commerce-product-card" key={product.id}>
              <Link href={`/shop/${encodeURIComponent(product.slug)}`} className="commerce-product-art" aria-label={`View ${product.title}`}>
                {product.thumbnail ? (
                  <Image src={product.thumbnail} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized />
                ) : <span aria-hidden="true">RI<span> / DIGITAL</span></span>}
              </Link>
              <div className="commerce-product-copy">
                <span className="commerce-product-category">{product.category?.name ?? product.productType.replaceAll("_", " ")}</span>
                <h2><Link href={`/shop/${encodeURIComponent(product.slug)}`}>{product.title}</Link></h2>
                <p>{product.shortDescription}</p>
                <strong>{formatPrice(price(product, currency), currency)}</strong>
                <AddToCartButton productId={product.id} />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="commerce-empty">{search ? "No products match that search." : "No published products are available yet."}</div>
      )}
    </CommerceFrame>
  );
}

export function ProductDetail({ slug }: { slug: string }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Product>(`/commerce/products/${encodeURIComponent(slug)}`)
      .then((result) => {
        if (active) setProduct(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Product could not load.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return <CommerceFrame eyebrow="DIGITAL PRODUCT" title="Loading product…"><div className="commerce-empty">Please wait.</div></CommerceFrame>;
  }
  if (error || !product) {
    return <CommerceFrame eyebrow="DIGITAL PRODUCT" title="This product is unavailable."><p className="commerce-error" role="alert">{error || "Product not found."}</p><Link className="commerce-text-link" href="/shop">Back to the shop</Link></CommerceFrame>;
  }

  return (
    <CommerceFrame eyebrow={product.category?.name ?? "DIGITAL PRODUCT"} title={product.title}>
      <div className="commerce-detail-grid">
        <CatalogViewTracker
          entityType="Product"
          entityId={product.id}
          eventType="PRODUCT_VIEW"
        />
        <div className="commerce-detail-art" aria-hidden="true">
          {product.thumbnail ? <Image src={product.thumbnail} alt="" fill sizes="(max-width: 700px) 100vw, 50vw" unoptimized /> : <span>RI<span> / DIGITAL</span></span>}
        </div>
        <div className="commerce-detail-copy">
          <p>{product.shortDescription}</p>
          <div className="commerce-currency" aria-label="Price currency">
            {(["NGN", "USD"] as Currency[]).map((value) => (
              <button type="button" key={value} className={currency === value ? "selected" : ""} onClick={() => setCurrency(value)}>{value}</button>
            ))}
          </div>
          <strong className="commerce-detail-price">{formatPrice(price(product, currency), currency)}</strong>
          <AddToCartButton productId={product.id} />
          <Link className="commerce-text-link" href="/cart">Go to cart ↗</Link>
          <div className="commerce-long-description">{product.description}</div>
        </div>
      </div>
    </CommerceFrame>
  );
}

export function CartPage() {
  const [cart, setCart] = useState<Cart | null>(null);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [couponCode, setCouponCode] = useState("");
  const [couponPreview, setCouponPreview] = useState<{
    couponCode: string;
    discount: number;
    total: number;
  } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCart = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsSignIn(false);
    try {
      const result = await customerRequest<Cart>("commerce/cart");
      setCart(result);
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setError(requestError instanceof Error ? requestError.message : "Your cart could not load.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  const total = useMemo(
    () => (cart?.items ?? []).reduce((sum, item) => sum + price(item.product, currency) * item.quantity, 0),
    [cart, currency],
  );

  async function previewCoupon() {
    if (!couponCode.trim()) {
      setCouponPreview(null);
      setCouponError("");
      return;
    }
    setCouponError("");
    try {
      const result = await customerRequest<{
        couponCode: string;
        discount: number;
        total: number;
      }>("commerce/cart/validate-coupon", {
        method: "POST",
        body: JSON.stringify({ couponCode: couponCode.trim(), currency }),
      });
      setCouponPreview(result);
    } catch (requestError) {
      setCouponPreview(null);
      setCouponError(
        requestError instanceof Error
          ? requestError.message
          : "Coupon could not be applied.",
      );
    }
  }

  async function remove(productId: string) {
    setBusy(true);
    setError("");
    try {
      await customerRequest<Cart>(`commerce/cart/items/${encodeURIComponent(productId)}`, { method: "DELETE" });
      await loadCart();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not remove this item.");
    } finally {
      setBusy(false);
    }
  }

  async function checkout(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    let orderCreated = false;
    try {
      const result = await customerRequest<{ invoice: { id: string; amountDue: number } }>(
        "commerce/checkout",
        {
          method: "POST",
          body: JSON.stringify({
            currency,
            couponCode: couponCode.trim() || undefined,
            notes: notes.trim() || undefined,
          }),
        },
      );
      orderCreated = true;
      trackAnalyticsAction("CHECKOUT_STARTED", { productType: "shop", currency });
      if (result.invoice.amountDue <= 0) {
        setNotice("Order created. No payment is due.");
        await loadCart();
        return;
      }
      await initializeInvoicePayment(result.invoice.id);
    } catch (checkoutError) {
      if (checkoutError instanceof CustomerApiError && checkoutError.status === 401) {
        setNeedsSignIn(true);
      }
      if (orderCreated) {
        setNotice("Your order and invoice were created, but checkout did not open.");
      }
      setError(checkoutError instanceof Error ? checkoutError.message : "Checkout could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <CommerceFrame eyebrow="YOUR BASKET" title="Cart & checkout">
      {loading ? <div className="commerce-empty">Loading your cart…</div> : null}
      {needsSignIn && <p className="commerce-error" role="alert">Sign in to manage your cart. <Link href="/login">Sign in</Link></p>}
      {error && !needsSignIn && <p className="commerce-error" role="alert">{error}</p>}
      {notice && <p className="commerce-message" role="status">{notice} <Link href="/account/commerce">View your orders</Link></p>}
      {!loading && !needsSignIn && cart && cart.items.length === 0 && (
        <div className="commerce-empty">
          <p>Your cart is empty.</p>
          <Link className="commerce-button" href="/shop">Explore digital products</Link>
        </div>
      )}
      {!loading && cart && cart.items.length > 0 && (
        <div className="commerce-cart-layout">
          <div className="commerce-cart-list">
            {cart.items.map((item) => (
              <article className="commerce-cart-row" key={item.productId}>
                <div>
                  <span className="commerce-product-category">{item.product.category?.name ?? "DIGITAL"}</span>
                  <h2><Link href={`/shop/${encodeURIComponent(item.product.slug)}`}>{item.product.title}</Link></h2>
                  <p>{item.quantity} × {formatPrice(price(item.product, currency), currency)}</p>
                </div>
                <div className="commerce-cart-actions">
                  <strong>{formatPrice(price(item.product, currency) * item.quantity, currency)}</strong>
                  <button className="commerce-link-button" type="button" onClick={() => void remove(item.productId)} disabled={busy}>Remove</button>
                </div>
              </article>
            ))}
            <Link className="commerce-text-link" href="/shop">← Continue shopping</Link>
          </div>
          <form className="commerce-checkout-card" onSubmit={checkout}>
            <p className="commerce-eyebrow">ORDER TOTAL</p>
            <div className="commerce-currency" aria-label="Checkout currency">
              {(["NGN", "USD"] as Currency[]).map((value) => (
                <button type="button" key={value} className={currency === value ? "selected" : ""} onClick={() => { setCurrency(value); setCouponPreview(null); }}>{value}</button>
              ))}
            </div>
            <div className="commerce-total"><span>Subtotal estimate</span><strong>{formatPrice(total, currency)}</strong></div>
            <label>
              Coupon code
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={couponCode}
                  onChange={(event) => {
                    setCouponCode(event.target.value);
                    setCouponPreview(null);
                  }}
                />
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={() => void previewCoupon()}
                  disabled={busy || !couponCode.trim()}
                >
                  Apply
                </button>
              </div>
            </label>
            {couponError && <p className="commerce-error" role="alert">{couponError}</p>}
            {couponPreview && (
              <div className="commerce-message" role="status">
                Code <strong>{couponPreview.couponCode}</strong> applied: −{formatPrice(couponPreview.discount, currency)} · Net total {formatPrice(couponPreview.total, currency)}
              </div>
            )}
            <label>Order note <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} /></label>
            <button className="commerce-button" type="submit" disabled={busy}>{busy ? "Preparing checkout…" : "Continue to secure payment"}</button>
            <small>Final total and any discount are confirmed by the API before payment.</small>
          </form>
        </div>
      )}
    </CommerceFrame>
  );
}
