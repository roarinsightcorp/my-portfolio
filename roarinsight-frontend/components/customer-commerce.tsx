"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Currency, formatPrice } from "@/lib/api";
import {
  CustomerApiError,
  customerRequest,
  initializeInvoicePayment,
} from "@/lib/customer-api";
import { trackAnalyticsAction } from "@/lib/analytics";

type Quote = {
  id: string;
  quoteNumber: string;
  status: string;
  currency: Currency;
  estimatedOneTimeTotal: number;
  estimatedMonthlyTotal: number;
  finalQuotedAmount?: number | null;
  projectSummary?: string | null;
  createdAt: string;
  validUntil?: string | null;
  items: { title: string; quantity: number }[];
};

type Order = {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  currency: Currency;
  total: number;
  createdAt: string;
  items: { title: string; quantity: number; total: number }[];
  invoices: { id: string; invoiceNumber: string; status: string }[];
};

type Invoice = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  currency: Currency;
  amountDue: number;
  amountPaid: number;
  status: string;
  dueDate?: string | null;
  issuedAt?: string;
  lineItems?: unknown;
  payments?: { reference: string; status: string; amount: number; currency: Currency }[];
};

type InvoiceDetail = Invoice & {
  notes?: string | null;
  order?: { orderNumber: string; items: { title: string; quantity: number; total: number }[] } | null;
};

type SubscriptionRecord = {
  id: string;
  planName: string;
  planSlug: string;
  currency: Currency;
  monthlyAmount: number;
  provider: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelledAt?: string | null;
};

type CommerceTab = "quotes" | "orders" | "invoices" | "payments" | "subscriptions";

const tabs: { id: CommerceTab; label: string }[] = [
  { id: "quotes", label: "Quotes" },
  { id: "orders", label: "Orders" },
  { id: "invoices", label: "Invoices" },
  { id: "payments", label: "PayTrain payments" },
  { id: "subscriptions", label: "Subscriptions" },
];

function dateLabel(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function statusLabel(value: string) {
  return value.replaceAll("_", " ");
}

export function CustomerCommercePage() {
  const [activeTab, setActiveTab] = useState<CommerceTab>("quotes");
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCommerce = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsSignIn(false);
    try {
      const [quoteRows, orderRows, invoiceRows, subRows] = await Promise.all([
        customerRequest<Quote[]>("commerce/quotes/mine"),
        customerRequest<Order[]>("commerce/orders/mine"),
        customerRequest<Invoice[]>("commerce/invoices/mine"),
        customerRequest<SubscriptionRecord[]>("commerce/subscriptions/mine").catch(() => [] as SubscriptionRecord[]),
      ]);
      setQuotes(quoteRows);
      setOrders(orderRows);
      setInvoices(invoiceRows);
      setSubscriptions(Array.isArray(subRows) ? subRows : []);
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setError(requestError instanceof Error ? requestError.message : "Your commerce records could not load.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCommerce();
  }, [loadCommerce]);

  async function acceptQuote(quote: Quote) {
    setBusy(true);
    setError("");
    setNotice("");
    let orderCreated = false;
    try {
      const result = await customerRequest<{ invoice: { id: string; amountDue: number } }>(
        `commerce/quotes/${encodeURIComponent(quote.id)}/accept`,
        { method: "POST" },
      );
      orderCreated = true;
      trackAnalyticsAction("QUOTE_ACCEPTED", { quoteId: quote.id });
      await loadCommerce();
      if (result.invoice.amountDue > 0) {
        await initializeInvoicePayment(result.invoice.id);
      } else {
        setNotice("Quote accepted and order created.");
      }
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      if (orderCreated) {
        setNotice("Your quote was accepted and an invoice was created. You can pay it from your invoices.");
      }
      setError(requestError instanceof Error ? requestError.message : "This quote could not be accepted.");
    } finally {
      setBusy(false);
    }
  }

  async function showInvoice(invoiceId: string) {
    setBusy(true);
    setError("");
    setSelectedInvoice(null);
    try {
      const detail = await customerRequest<InvoiceDetail>(
        `commerce/invoices/${encodeURIComponent(invoiceId)}`,
      );
      setSelectedInvoice(detail);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Invoice details could not load.");
    } finally {
      setBusy(false);
    }
  }

  async function payInvoice(invoiceId: string) {
    setBusy(true);
    setError("");
    try {
      await initializeInvoicePayment(invoiceId);
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setError(requestError instanceof Error ? requestError.message : "Payment could not start.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelSubscription(subscriptionId: string) {
    if (!window.confirm("Cancel this subscription?")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await customerRequest(`commerce/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
        method: "POST",
      });
      setNotice("Subscription cancelled.");
      await loadCommerce();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Subscription could not be cancelled.");
    } finally {
      setBusy(false);
    }
  }

  const visibleInvoices = selectedInvoice
    ? invoices.filter((invoice) => invoice.id === selectedInvoice.id)
    : invoices;

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">RoarInsight<span>YOUR COMMERCE</span></Link>
        <nav aria-label="Account commerce navigation">
          <Link href="/">Home</Link>
          <Link href="/shop">Shop</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/account">Account</Link>
        </nav>
      </header>
      <section className="commerce-shell">
        <p className="commerce-eyebrow">YOUR BUSINESS WITH ROARINSIGHT</p>
        <h1 className="commerce-title">Quotes, orders & invoices.</h1>
        <div className="commerce-tabs" role="tablist" aria-label="Commerce records">
          {tabs.map((tab) => (
            <button type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? "active" : ""} key={tab.id} onClick={() => { setActiveTab(tab.id); setSelectedInvoice(null); }}>
              {tab.label}
              <span>
                {tab.id === "quotes"
                  ? quotes.length
                  : tab.id === "orders"
                    ? orders.length
                    : tab.id === "invoices"
                      ? invoices.length
                      : tab.id === "subscriptions"
                        ? subscriptions.length
                        : invoices.reduce((total, invoice) => total + (invoice.payments?.length ?? 0), 0)}
              </span>
            </button>
          ))}
          <button type="button" className="commerce-refresh" onClick={() => void loadCommerce()} disabled={loading}>Refresh</button>
        </div>
        {error && <p className="commerce-error" role="alert">{error}</p>}
        {notice && <p className="commerce-message" role="status">{notice} <Link href="/account/commerce">Open invoices</Link></p>}
        {needsSignIn && (
          <div className="commerce-empty">
            <p>Sign in to see your personal records.</p>
            <Link className="commerce-button" href="/login">Sign in</Link>
          </div>
        )}
        {loading && !needsSignIn ? <div className="commerce-empty">Loading your records…</div> : null}
        {!loading && !needsSignIn && activeTab === "quotes" && (
          <RecordList empty="No quotes are linked to this account yet. Configure a solution to request one." items={quotes}>
            {(quote) => (
              <article className="commerce-record" key={quote.id}>
                <div className="commerce-record-head">
                  <span>{quote.quoteNumber}</span>
                  <b className="commerce-status">{statusLabel(quote.status)}</b>
                </div>
                <p>{quote.projectSummary || "Configured RoarInsight solution"}</p>
                {quote.items?.length > 0 && <ul>{quote.items.map((item, index) => <li key={`${item.title}-${index}`}>{item.title} · Qty {item.quantity}</li>)}</ul>}
                <div className="commerce-record-foot">
                  <span>Estimate {formatPrice(quote.estimatedOneTimeTotal, quote.currency)}{quote.estimatedMonthlyTotal > 0 ? ` + ${formatPrice(quote.estimatedMonthlyTotal, quote.currency)}/mo` : ""}</span>
                  <span>Valid until {dateLabel(quote.validUntil)}</span>
                </div>
                {quote.finalQuotedAmount != null && <p className="commerce-final-price">Final quote: {formatPrice(quote.finalQuotedAmount, quote.currency)}</p>}
                {quote.status === "SENT" && quote.finalQuotedAmount != null && quote.finalQuotedAmount > 0 && (
                  <button className="commerce-button" type="button" onClick={() => void acceptQuote(quote)} disabled={busy}>
                    {busy ? "Working…" : "Accept quote & continue"}
                  </button>
                )}
              </article>
            )}
          </RecordList>
        )}
        {!loading && !needsSignIn && activeTab === "orders" && (
          <RecordList empty="Orders created from your accepted quotes or checkout will appear here." items={orders}>
            {(order) => (
              <article className="commerce-record" key={order.id}>
                <div className="commerce-record-head">
                  <span>{order.orderNumber}</span>
                  <b className="commerce-status">{statusLabel(order.paymentStatus)}</b>
                </div>
                <div className="commerce-record-foot">
                  <span>{formatPrice(order.total, order.currency)}</span>
                  <span>{dateLabel(order.createdAt)}</span>
                </div>
                <p>Fulfillment: {statusLabel(order.orderStatus)}</p>
                <ul>{order.items.map((item, index) => <li key={`${item.title}-${index}`}>{item.title} · Qty {item.quantity} · {formatPrice(item.total, order.currency)}</li>)}</ul>
                {order.invoices.map((invoice) => <button className="commerce-link-button" type="button" key={invoice.id} onClick={() => { setActiveTab("invoices"); void showInvoice(invoice.id); }}>Invoice {invoice.invoiceNumber} ↗</button>)}
              </article>
            )}
          </RecordList>
        )}
        {!loading && !needsSignIn && activeTab === "invoices" && (
          <>
            {selectedInvoice && <button className="commerce-link-button" type="button" onClick={() => setSelectedInvoice(null)}>← All invoices</button>}
            <RecordList empty="Invoices connected to this account will appear here." items={visibleInvoices}>
              {(invoice) => (
                <article className="commerce-record" key={invoice.id}>
                  <div className="commerce-record-head">
                    <span>{invoice.invoiceNumber}</span>
                    <b className="commerce-status">{statusLabel(invoice.status)}</b>
                  </div>
                  <div className="commerce-record-foot">
                    <span>{formatPrice(invoice.amountPaid, invoice.currency)} paid of {formatPrice(invoice.amountDue, invoice.currency)}</span>
                    <span>Due {dateLabel(invoice.dueDate)}</span>
                  </div>
                  <div className="commerce-record-actions">
                    <button className="commerce-link-button" type="button" onClick={() => void showInvoice(invoice.id)} disabled={busy}>View details</button>
                    <button className="commerce-link-button" type="button" onClick={() => window.print()}>Print / PDF receipt</button>
                    {invoice.amountDue > invoice.amountPaid && !["CANCELLED", "DRAFT"].includes(invoice.status) && (
                      <button className="commerce-button" type="button" onClick={() => void payInvoice(invoice.id)} disabled={busy}>Pay balance</button>
                    )}
                  </div>
                  {selectedInvoice?.id === invoice.id && <InvoiceDetails invoice={selectedInvoice} />}
                  {invoice.payments?.length ? (
                    <div className="commerce-payment-history">
                      {invoice.payments.map((payment) => <div key={payment.reference}><span>{payment.reference}</span><b>{statusLabel(payment.status)}</b><span>{formatPrice(payment.amount, payment.currency)}</span></div>)}
                    </div>
                  ) : null}
                </article>
              )}
            </RecordList>
          </>
        )}
        {!loading && !needsSignIn && activeTab === "payments" && (
          <div className="commerce-payment-list">
            {invoices.flatMap((invoice) =>
              (invoice.payments ?? []).map((payment) => (
                <article className="commerce-record" key={`${invoice.id}-${payment.reference}`}>
                  <div className="commerce-record-head">
                    <span>{invoice.invoiceNumber}</span>
                    <b className="commerce-status">{statusLabel(payment.status)}</b>
                  </div>
                  <div className="commerce-record-foot">
                    <span>{formatPrice(payment.amount, payment.currency)}</span>
                    <span>Provider · {statusLabel(payment.status === "SUCCESS" ? "Paystack" : "PayTrain")}</span>
                  </div>
                  <p>Reference: {payment.reference}</p>
                  <button
                    className="commerce-link-button"
                    type="button"
                    onClick={() => {
                      setActiveTab("invoices");
                      void showInvoice(invoice.id);
                    }}
                  >
                    View invoice ↗
                  </button>
                </article>
              )),
            )}
            {invoices.every((invoice) => !invoice.payments?.length) && (
              <div className="commerce-empty">
                No PayTrain payment activity is linked to this account yet.
              </div>
            )}
          </div>
        )}
        {!loading && !needsSignIn && activeTab === "subscriptions" && (
          <RecordList
            empty="Active recurring plans or retainers linked to your account will appear here."
            items={subscriptions}
          >
            {(sub) => (
              <article className="commerce-record" key={sub.id}>
                <div className="commerce-record-head">
                  <span>{sub.planName}</span>
                  <b className="commerce-status">{statusLabel(sub.status)}</b>
                </div>
                <div className="commerce-record-foot">
                  <span>{formatPrice(sub.monthlyAmount, sub.currency)} / month · {sub.provider}</span>
                  <span>Current period ends {dateLabel(sub.currentPeriodEnd)}</span>
                </div>
                {sub.status === "ACTIVE" && (
                  <div className="commerce-record-actions">
                    <button
                      type="button"
                      className="commerce-link-button"
                      disabled={busy}
                      onClick={() => void cancelSubscription(sub.id)}
                    >
                      Cancel subscription
                    </button>
                  </div>
                )}
              </article>
            )}
          </RecordList>
        )}
        <div className="commerce-bottom-links">
          <Link href="/#configure">Request a quote ↗</Link>
          <Link href="/shop">Browse products ↗</Link>
        </div>
      </section>
    </main>
  );
}

function InvoiceDetails({ invoice }: { invoice: InvoiceDetail }) {
  const lines = Array.isArray(invoice.lineItems)
    ? invoice.lineItems.filter((line): line is { title?: string; quantity?: number; unitPrice?: number } =>
        Boolean(line && typeof line === "object"),
      )
    : [];
  return (
    <div className="commerce-invoice-details">
      <p>Issued {dateLabel(invoice.issuedAt)}{invoice.order?.orderNumber ? ` · Order ${invoice.order.orderNumber}` : ""}</p>
      {invoice.notes && <p>{invoice.notes}</p>}
      {lines.length > 0 && <ul>{lines.map((line, index) => <li key={`${line.title}-${index}`}>{line.title ?? "Item"}{line.quantity ? ` · Qty ${line.quantity}` : ""}{line.unitPrice != null ? ` · ${formatPrice(line.unitPrice, invoice.currency)}` : ""}</li>)}</ul>}
    </div>
  );
}

function RecordList<T>({
  items,
  empty,
  children,
}: {
  items: T[];
  empty: string;
  children: (item: T) => React.ReactNode;
}) {
  if (items.length === 0) return <div className="commerce-empty">{empty}</div>;
  return <div className="commerce-record-list">{items.map(children)}</div>;
}

export function CheckoutReturnPage() {
  const [status, setStatus] = useState<"loading" | "success" | "pending" | "error">("loading");
  const [message, setMessage] = useState("Confirming your payment with the provider…");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference") || params.get("trxref");
    if (!reference) {
      setStatus("error");
      setMessage("No payment reference was returned. Check your invoices for the latest status.");
      return;
    }

    customerRequest<{ status: string; amount: number; currency: Currency }>(
      `commerce/payments/verify/${encodeURIComponent(reference)}`,
      { method: "POST" },
    )
      .then((result) => {
        if (result.status === "SUCCESS") {
          trackAnalyticsAction("PAYMENT_COMPLETED", { amount: result.amount, currency: result.currency });
          setStatus("success");
          setMessage("Payment confirmed. Your invoice and order have been updated.");
        } else {
          setStatus("pending");
          setMessage("Payment is not confirmed yet. Check your invoice status again shortly.");
        }
      })
      .catch((requestError: unknown) => {
        setStatus("pending");
        if (requestError instanceof CustomerApiError && requestError.status === 401) {
          setNeedsSignIn(true);
        }
        setMessage(requestError instanceof Error ? requestError.message : "Payment could not be confirmed yet.");
      });
  }, []);

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">RoarInsight<span>PAYMENT STATUS</span></Link>
        <nav aria-label="Payment status navigation">
          <Link href="/">Home</Link>
          <Link href="/account/commerce">Orders & billing</Link>
        </nav>
      </header>
      <section className="commerce-return-card">
        <p className="commerce-eyebrow">SECURE CHECKOUT</p>
        <div className={`commerce-return-mark ${status}`} aria-hidden="true">{status === "success" ? "✓" : status === "loading" ? "…" : "↻"}</div>
        <h1>{status === "success" ? "Payment received." : status === "loading" ? "Checking payment." : status === "error" ? "Could not check payment." : "Payment not confirmed yet."}</h1>
        <p role={status === "error" ? "alert" : "status"}>{message}</p>
        <div className="commerce-return-actions">
          {needsSignIn && <Link className="commerce-button" href="/login">Sign in to verify</Link>}
          <Link className="commerce-button" href="/account/commerce">View quotes, orders & invoices</Link>
        </div>
      </section>
    </main>
  );
}
