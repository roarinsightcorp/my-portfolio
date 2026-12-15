"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminBusinessIntelligence } from "@/components/admin-business-intelligence";
import { AdminCatalogManager } from "@/components/admin-catalog-manager";
import {
  AdminAuditLogsPanel,
  AdminConfiguratorCmsPanel,
  AdminCouponsPanel,
  AdminUsersRbacPanel,
} from "@/components/admin-operations-panels";
import { adminRequest } from "@/lib/admin-api";
import { PaymentProviderSettings } from "@/components/payment-provider-settings";
import { usePrivilegedSessionGuard } from "@/lib/privileged-session-guard";

type AdminUser = {
  id?: string;
  email?: string;
  username?: string;
  roles?: string[];
};

type PageResult<T> = {
  data: T[];
  meta: { total: number };
};

type Quote = {
  id: string;
  quoteNumber: string;
  clientName: string;
  clientEmail: string;
  companyName?: string | null;
  status: string;
  currency: "NGN" | "USD";
  estimatedOneTimeTotal: number;
  finalQuotedAmount?: number | null;
  projectSummary?: string | null;
  adminNotes?: string | null;
  validUntil?: string | null;
  createdAt: string;
  items?: { title: string; quantity: number }[];
};

type Inquiry = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
  subject: string;
  message: string;
  status: string;
  internalNotes?: string | null;
  createdAt: string;
};

type PaymentRecord = {
  id: string;
  provider: string;
  reference: string;
  amount: number;
  currency: "NGN" | "USD";
  status: string;
  paymentMethod?: string | null;
  proofUrl?: string | null;
  paidAt?: string | null;
  createdAt: string;
  invoice?: { invoiceNumber: string; clientName: string; clientEmail: string } | null;
  order?: { orderNumber: string } | null;
};

type Order = {
  id: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  currency: "NGN" | "USD";
  total: number;
  notes?: string | null;
  createdAt: string;
  user?: { email: string; username: string } | null;
  items: { title: string; quantity: number; total: number }[];
  invoices: {
    id: string;
    invoiceNumber: string;
    amountDue: number;
    amountPaid: number;
    status: string;
    currency: "NGN" | "USD";
  }[];
};

type Invoice = {
  id: string;
  invoiceNumber: string;
  clientName: string;
  clientEmail: string;
  currency: "NGN" | "USD";
  amountDue: number;
  amountPaid: number;
  status: string;
  dueDate?: string | null;
  payments: PaymentRecord[];
};

type Dashboard = {
  totals: {
    inquiries: number;
    quotes: number;
    orders: number;
  };
  revenue: Record<string, { totalAmount: number; transactions: number }>;
};

type PortalData = {
  dashboard: Dashboard;
  quotes: Quote[];
  inquiries: Inquiry[];
  orders: Order[];
  invoices: Invoice[];
  payments: PaymentRecord[];
};

type PortalTab =
  | "overview"
  | "quotes"
  | "inquiries"
  | "orders"
  | "invoices"
  | "payments"
  | "coupons"
  | "catalog"
  | "cms"
  | "users"
  | "audit"
  | "intelligence"
  | "payment-settings";

const tabs: { id: PortalTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "quotes", label: "Quotes" },
  { id: "inquiries", label: "Inquiries" },
  { id: "orders", label: "Orders" },
  { id: "invoices", label: "Invoices" },
  { id: "payments", label: "Payments" },
  { id: "coupons", label: "Coupons" },
  { id: "catalog", label: "Products & services" },
  { id: "cms", label: "Configurator & portfolio" },
  { id: "users", label: "Users & RBAC" },
  { id: "audit", label: "Audit logs" },
  { id: "intelligence", label: "Business intelligence" },
  { id: "payment-settings", label: "Payment providers" },
];

const quoteStatuses = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "SENT",
  "ACCEPTED",
  "REJECTED",
  "EXPIRED",
];
const inquiryStatuses = ["NEW", "REVIEWING", "QUALIFIED", "CONVERTED", "ARCHIVED"];
const orderStatuses = ["PENDING", "CONFIRMED", "IN_PROGRESS", "COMPLETED", "CANCELLED"];

function money(amount: number, currency: string) {
  return new Intl.NumberFormat(currency === "NGN" ? "en-NG" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function StatusPill({ value }: { value: string }) {
  return <span className={`admin-status status-${value.toLowerCase()}`}>{value.replaceAll("_", " ")}</span>;
}

export function AdminPortal() {
  const [user, setUser] = useState<AdminUser | null>(null);
  usePrivilegedSessionGuard(user?.roles ?? [], { endpoint: "/api/admin/logout" });
  const [data, setData] = useState<PortalData | null>(null);
  const [activeTab, setActiveTab] = useState<PortalTab>("overview");
  const [loginLoading, setLoginLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paymentLink, setPaymentLink] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});
  const [quoteNotes, setQuoteNotes] = useState<Record<string, string>>({});
  const [inquiryNotes, setInquiryNotes] = useState<Record<string, string>>({});
  const [orderNotes, setOrderNotes] = useState<Record<string, string>>({});
  const [recordFilter, setRecordFilter] = useState("");

  const loadData = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [dashboard, quotes, inquiries, orders, invoices, payments] =
        await Promise.all([
          adminRequest<Dashboard>("operations/analytics/summary"),
          adminRequest<PageResult<Quote>>("commerce/quotes?page=1&limit=100"),
          adminRequest<PageResult<Inquiry>>("inquiries?page=1&limit=100"),
          adminRequest<PageResult<Order>>("commerce/orders?page=1&limit=100"),
          adminRequest<PageResult<Invoice>>("commerce/invoices?page=1&limit=100"),
          adminRequest<PageResult<PaymentRecord>>("commerce/payments?page=1&limit=100"),
        ]);
      setData({
        dashboard,
        quotes: quotes.data,
        inquiries: inquiries.data,
        orders: orders.data,
        invoices: invoices.data,
        payments: payments.data,
      });
      setQuoteAmounts((current) => {
        const next = { ...current };
        for (const quote of quotes.data) {
          if (next[quote.id] === undefined) {
            next[quote.id] = String(
              quote.finalQuotedAmount ?? quote.estimatedOneTimeTotal,
            );
          }
        }
        return next;
      });
      setQuoteNotes((current) => {
        const next = { ...current };
        for (const quote of quotes.data) {
          if (next[quote.id] === undefined) next[quote.id] = quote.adminNotes ?? "";
        }
        return next;
      });
      setOrderNotes((current) => {
        const next = { ...current };
        for (const order of orders.data) {
          if (next[order.id] === undefined) next[order.id] = order.notes ?? "";
        }
        return next;
      });
      setInquiryNotes((current) => {
        const next = { ...current };
        for (const inquiry of inquiries.data) {
          if (next[inquiry.id] === undefined) next[inquiry.id] = inquiry.internalNotes ?? "";
        }
        return next;
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not load the owner portal.",
      );
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminRequest<{ user: AdminUser | null }>("session")
      .then((result) => {
        if (active) setUser(result.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoginLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user) void loadData();
  }, [loadData, user]);

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest<{ user: AdminUser }>("login", {
        method: "POST",
        body: JSON.stringify({ identifier, password }),
      });
      setUser(result.user);
      setPassword("");
    } catch (loginError) {
      setError(
        loginError instanceof Error ? loginError.message : "Sign-in failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    try {
      await adminRequest<{ ok: boolean }>("logout", { method: "POST" });
      setUser(null);
      setData(null);
      setNotice("");
      setError("");
    } catch (logoutError) {
      setError(
        logoutError instanceof Error ? logoutError.message : "Sign-out failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function updateQuote(quote: Quote, nextStatus?: string) {
    setError("");
    setNotice("");
    try {
      const amount = Number(quoteAmounts[quote.id]);
      if (!Number.isInteger(amount) || amount < 0) {
        throw new Error("Enter a whole-number quote amount.");
      }
      await adminRequest(`commerce/quotes/${quote.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          finalQuotedAmount: amount,
          adminNotes: quoteNotes[quote.id] ?? quote.adminNotes ?? "",
          ...(nextStatus ? { status: nextStatus } : {}),
        }),
      });
      setNotice(`Quote ${quote.quoteNumber} updated.`);
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Quote update failed.");
    }
  }

  async function acceptQuote(quote: Quote) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const amount = Number(quoteAmounts[quote.id]);
      if (!Number.isInteger(amount) || amount <= 0) {
        throw new Error("Set a final quote amount greater than zero first.");
      }
      await adminRequest(`commerce/quotes/${quote.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          finalQuotedAmount: amount,
          adminNotes: quoteNotes[quote.id] ?? quote.adminNotes ?? "",
          status: "ACCEPTED",
        }),
      });
      const result = await adminRequest<{ invoice: { invoiceNumber: string } }>(
        `commerce/quotes/${quote.id}/accept`,
        { method: "POST" },
      );
      setNotice(`Quote converted. Invoice ${result.invoice.invoiceNumber} is ready.`);
      setActiveTab("invoices");
      await loadData();
    } catch (acceptError) {
      setError(acceptError instanceof Error ? acceptError.message : "Could not convert quote.");
    } finally {
      setBusy(false);
    }
  }

  async function updateInquiry(inquiry: Inquiry, status?: string) {
    setError("");
    try {
      await adminRequest(`inquiries/${inquiry.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          internalNotes: inquiryNotes[inquiry.id] ?? inquiry.internalNotes ?? "",
          ...(status ? { status } : {}),
        }),
      });
      setNotice(`Inquiry from ${inquiry.name} updated.`);
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Inquiry update failed.");
    }
  }

  async function updateOrder(order: Order, orderStatus?: string) {
    setError("");
    try {
      await adminRequest(`commerce/orders/${order.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          notes: orderNotes[order.id] ?? order.notes ?? "",
          ...(orderStatus ? { orderStatus } : {}),
        }),
      });
      setNotice(`Order ${order.orderNumber} updated.`);
      await loadData();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Order update failed.");
    }
  }

  async function createPaymentLink(invoice: Invoice) {
    setError("");
    setNotice("");
    setPaymentLink("");
    try {
      const result = await adminRequest<{
        invoiceNumber: string;
        paymentUrl: string;
        expiresAt: string;
        emailSentTo: string;
      }>(`commerce/invoices/${invoice.id}/payment-link`, { method: "POST" });
      setPaymentLink(result.paymentUrl);
      try {
        await navigator.clipboard.writeText(result.paymentUrl);
        setNotice(`Payment link for ${invoice.invoiceNumber} sent to ${result.emailSentTo} and copied. Expires ${dateLabel(result.expiresAt)}.`);
      } catch {
        setNotice(`Payment link for ${invoice.invoiceNumber} sent to ${result.emailSentTo}. Copy it below if needed; expires ${dateLabel(result.expiresAt)}.`);
      }
    } catch (linkError) {
      setError(
        linkError instanceof Error
          ? linkError.message
          : "Could not create or copy the payment link.",
      );
    }
  }

  async function verifyManualPayment(payment: PaymentRecord) {
    setError("");
    setNotice("");
    try {
      await adminRequest(`commerce/payments/${payment.id}/verify-manual`, {
        method: "PATCH",
      });
      setNotice(`Manual payment ${payment.reference} verified.`);
      await loadData();
    } catch (verifyError) {
      setError(
        verifyError instanceof Error
          ? verifyError.message
          : "Could not verify the manual payment.",
      );
    }
  }

  async function refundPayment(payment: PaymentRecord) {
    const reason = window.prompt(
      `Enter refund reason for ${payment.reference} (${money(payment.amount, payment.currency)}):`,
      "Customer refund",
    );
    if (reason === null) return;
    const dispatch =
      ["PAYSTACK", "PAYPAL"].includes(payment.provider) &&
      window.confirm(
        `Dispatch refund directly via ${payment.provider} API? Click Cancel to record a manual/dashboard-confirmed refund instead.`,
      );
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(`commerce/payments/${payment.id}/refund`, {
        method: "POST",
        body: JSON.stringify({
          reason: reason.trim() || undefined,
          dispatchToGateway: dispatch,
        }),
      });
      setNotice(`Payment ${payment.reference} marked refunded.`);
      await loadData();
    } catch (refundError) {
      setError(
        refundError instanceof Error
          ? refundError.message
          : "Payment refund failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function copyPaymentLink() {
    try {
      await navigator.clipboard.writeText(paymentLink);
      setNotice("Payment link copied.");
    } catch {
      setNotice("Select and copy the payment link above.");
    }
  }

  if (loginLoading) {
    return <main className="admin-login-page"><p>Checking administrator session…</p></main>;
  }

  if (!user) {
    return (
      <main className="admin-login-page">
        <Link className="admin-back-link" href="/">← Back to RoarInsight</Link>
        <form className="admin-login-card" onSubmit={submitLogin}>
          <span className="admin-kicker">ROARINSIGHT · MANAGEMENT ACCESS</span>
          <h1>Welcome back.</h1>
          <p>Sign in with an owner, administrator, or manager account to manage business operations and the catalog.</p>
          <label>
            Email or username
            <input
              autoComplete="username"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          {error && <p className="admin-alert" role="alert">{error}</p>}
          <button className="admin-primary-button" disabled={busy}>
            {busy ? "Signing in…" : "Sign in securely"}
          </button>
          <small>Management access only. Customer accounts cannot enter this portal.</small>
        </form>
      </main>
    );
  }

  const revenueNgn = data?.dashboard.revenue.NGN?.totalAmount ?? 0;
  const revenueUsd = data?.dashboard.revenue.USD?.totalAmount ?? 0;
  const isManager =
    user.roles?.includes("MANAGER") &&
    !user.roles.includes("ADMIN") &&
    !user.roles.includes("SUPER_ADMIN");
  const isOwner = user.roles?.includes("SUPER_ADMIN") ?? false;
  const canManageSupportBilling = user.roles?.some((role) => ["ADMIN", "SUPER_ADMIN"].includes(role)) ?? false;
  const visibleTabs = tabs.filter(
    (tab) => tab.id !== "payment-settings" || isOwner,
  );

  return (
    <main className="admin-page">
      <header className="admin-topbar">
        <Link className="admin-brand" href="/"><span>R</span> RoarInsight <small>{isManager ? "MANAGER DESK" : "OWNER DESK"}</small></Link>
        <div className="admin-user">
          <span>{user.email || user.username}</span>
          <button type="button" onClick={signOut} disabled={busy}>Sign out</button>
        </div>
      </header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <span className="admin-kicker">{isManager ? "MANAGER WORKSPACE" : "OWNER WORKSPACE"}</span>
          <nav aria-label="Management portal sections">
            {visibleTabs.map((tab) => (
              <button
                type="button"
                key={tab.id}
                className={activeTab === tab.id ? "active" : ""}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
                {tab.id === "quotes" && data && <small>{data.quotes.length}</small>}
                {tab.id === "inquiries" && data && <small>{data.inquiries.length}</small>}
              </button>
            ))}
          </nav>
          {canManageSupportBilling && <Link className="admin-site-link" href="/support/manage">Support billing controls ↗</Link>}
          <Link className="admin-site-link" href="/">View public website ↗</Link>
        </aside>

        <section className="admin-content">
          <div className="admin-content-heading">
            <div>
              <span className="admin-kicker">{isManager ? "MANAGER WORKSPACE" : "OWNER WORKSPACE"}</span>
              <h1>{tabs.find((tab) => tab.id === activeTab)?.label}</h1>
            </div>
            <button type="button" className="admin-refresh" onClick={() => void loadData()} disabled={busy}>
              {busy ? "Updating…" : "Refresh"}
            </button>
          </div>
          {error && <p className="admin-alert" role="alert">{error}</p>}
          {notice && <p className="admin-notice" role="status">{notice}</p>}
          {paymentLink && (
            <div className="admin-payment-link">
              <code>{paymentLink}</code>
              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => void copyPaymentLink()}
              >
                Copy link
              </button>
            </div>
          )}
          {!data ? (
            <div className="admin-empty">Loading business records…</div>
          ) : (
            <>
              {activeTab === "overview" && (
                <div className="admin-view">
                  <div className="admin-metrics">
                    <Metric label="New inquiries" value={data.dashboard.totals.inquiries} />
                    <Metric label="Quotes" value={data.dashboard.totals.quotes} />
                    <Metric label="Orders" value={data.dashboard.totals.orders} />
                    <Metric label="Payments received" value={money(revenueNgn, "NGN")} detail={`${data.dashboard.revenue.NGN?.transactions ?? 0} NGN payments`} />
                    <Metric label="USD payments" value={money(revenueUsd, "USD")} detail={`${data.dashboard.revenue.USD?.transactions ?? 0} USD payments`} />
                  </div>
                  <div className="admin-section-heading"><h2>Needs attention</h2><span>Latest records from the API</span></div>
                  <div className="admin-card-grid">
                    <SummaryCard title="Quotes awaiting review" count={data.quotes.filter((quote) => ["SUBMITTED", "UNDER_REVIEW"].includes(quote.status)).length} onClick={() => setActiveTab("quotes")} />
                    <SummaryCard title="New inquiries" count={data.inquiries.filter((inquiry) => inquiry.status === "NEW").length} onClick={() => setActiveTab("inquiries")} />
                    <SummaryCard title="Payments pending" count={data.payments.filter((payment) => ["PENDING", "PROCESSING"].includes(payment.status)).length} onClick={() => setActiveTab("payments")} />
                  </div>
                  <p className="admin-footnote">Revenue totals reflect recorded successful payments; confirm settlement and fees in Paystack.</p>
                </div>
              )}

              {activeTab === "catalog" && <AdminCatalogManager />}
              {activeTab === "coupons" && <AdminCouponsPanel />}
              {activeTab === "cms" && <AdminConfiguratorCmsPanel />}
              {activeTab === "users" && <AdminUsersRbacPanel />}
              {activeTab === "audit" && <AdminAuditLogsPanel />}
              {activeTab === "intelligence" && <AdminBusinessIntelligence />}
              {activeTab === "payment-settings" && isOwner && <PaymentProviderSettings />}

              {["quotes", "inquiries", "orders", "invoices", "payments"].includes(activeTab) && (
                <div style={{ marginBottom: 16 }}>
                  <input
                    type="search"
                    placeholder={`Filter ${activeTab}…`}
                    value={recordFilter}
                    onChange={(event) => setRecordFilter(event.target.value)}
                    style={{ width: "min(360px, 100%)", minHeight: 36, padding: "6px 10px", border: "1px solid var(--line)", borderRadius: 5 }}
                  />
                </div>
              )}

              {activeTab === "quotes" && (
                <RecordList
                  empty="No quotes have been submitted yet."
                  items={data.quotes.filter((q) => !recordFilter.trim() || `${q.quoteNumber} ${q.clientName} ${q.clientEmail} ${q.status}`.toLowerCase().includes(recordFilter.toLowerCase()))}
                  render={(quote) => (
                    <article className="admin-record" key={quote.id}>
                      <div className="admin-record-head">
                        <div><span className="admin-reference">{quote.quoteNumber}</span><StatusPill value={quote.status} /></div>
                        <time>{dateLabel(quote.createdAt)}</time>
                      </div>
                      <h2>{quote.clientName}{quote.companyName ? ` · ${quote.companyName}` : ""}</h2>
                      <a className="admin-contact-link" href={`mailto:${quote.clientEmail}`}>{quote.clientEmail}</a>
                      {quote.projectSummary && <p>{quote.projectSummary}</p>}
                      {quote.items?.length ? <ul className="admin-line-items">{quote.items.map((item, index) => <li key={`${item.title}-${index}`}>{item.title} · Qty {item.quantity}</li>)}</ul> : null}
                      <div className="admin-record-actions">
                        <label className="admin-inline-field">
                          Final price ({quote.currency})
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={quoteAmounts[quote.id] ?? ""}
                            onChange={(event) => setQuoteAmounts((current) => ({ ...current, [quote.id]: event.target.value }))}
                          />
                        </label>
                        <label className="admin-inline-field admin-notes-field">
                          Internal note
                          <textarea
                            rows={2}
                            value={quoteNotes[quote.id] ?? ""}
                            onChange={(event) => setQuoteNotes((current) => ({ ...current, [quote.id]: event.target.value }))}
                          />
                        </label>
                        <label className="admin-inline-field">
                          Status
                          <select value={quote.status} onChange={(event) => void updateQuote(quote, event.target.value)} disabled={busy || quote.status === "CONVERTED_TO_ORDER"}>
                            {quoteStatuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                            {quote.status === "CONVERTED_TO_ORDER" && <option value={quote.status}>{quote.status.replaceAll("_", " ")}</option>}
                          </select>
                        </label>
                        <button type="button" className="admin-secondary-button" onClick={() => void updateQuote(quote)} disabled={busy}>Save price</button>
                        <button type="button" className="admin-primary-button" onClick={() => void acceptQuote(quote)} disabled={busy || quote.status === "CONVERTED_TO_ORDER"}>Accept → invoice</button>
                      </div>
                    </article>
                  )}
                />
              )}

              {activeTab === "inquiries" && (
                <RecordList
                  empty="No inquiries have been submitted yet."
                  items={data.inquiries.filter((inq) => !recordFilter.trim() || `${inq.name} ${inq.email} ${inq.subject} ${inq.status}`.toLowerCase().includes(recordFilter.toLowerCase()))}
                  render={(inquiry) => (
                    <article className="admin-record" key={inquiry.id}>
                      <div className="admin-record-head">
                        <div><span className="admin-reference">{inquiry.subject}</span><StatusPill value={inquiry.status} /></div>
                        <time>{dateLabel(inquiry.createdAt)}</time>
                      </div>
                      <h2>{inquiry.name}{inquiry.company ? ` · ${inquiry.company}` : ""}</h2>
                      <a className="admin-contact-link" href={`mailto:${inquiry.email}`}>{inquiry.email}</a>
                      {inquiry.phone && <a className="admin-contact-link" href={`tel:${inquiry.phone}`}>{inquiry.phone}</a>}
                      <p className="admin-message">{inquiry.message}</p>
                      <div className="admin-record-actions">
                        <label className="admin-inline-field">
                          Update lead status
                          <select value={inquiry.status} onChange={(event) => void updateInquiry(inquiry, event.target.value)} disabled={busy}>
                            {inquiryStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                          </select>
                        </label>
                        <label className="admin-inline-field admin-notes-field">
                          Internal note
                          <textarea
                            rows={2}
                            value={inquiryNotes[inquiry.id] ?? ""}
                            onChange={(event) => setInquiryNotes((current) => ({ ...current, [inquiry.id]: event.target.value }))}
                          />
                        </label>
                        <button type="button" className="admin-secondary-button" onClick={() => void updateInquiry(inquiry)} disabled={busy}>
                          Save note
                        </button>
                      </div>
                    </article>
                  )}
                />
              )}

              {activeTab === "orders" && (
                <RecordList
                  empty="Orders created from accepted quotes or checkout will appear here."
                  items={data.orders.filter((o) => !recordFilter.trim() || `${o.orderNumber} ${o.orderStatus} ${o.paymentStatus} ${o.user?.email ?? ""}`.toLowerCase().includes(recordFilter.toLowerCase()))}
                  render={(order) => (
                    <article className="admin-record" key={order.id}>
                      <div className="admin-record-head">
                        <div><span className="admin-reference">{order.orderNumber}</span><StatusPill value={order.paymentStatus} /></div>
                        <time>{dateLabel(order.createdAt)}</time>
                      </div>
                      <h2>{money(order.total, order.currency)}</h2>
                      <p>{order.user?.email || "Customer email is on the invoice"}</p>
                      <ul className="admin-line-items">{order.items.map((item, index) => <li key={`${item.title}-${index}`}>{item.title} · Qty {item.quantity} · {money(item.total, order.currency)}</li>)}</ul>
                      <div className="admin-record-actions">
                        <label className="admin-inline-field">
                          Fulfillment
                          <select value={order.orderStatus} onChange={(event) => void updateOrder(order, event.target.value)} disabled={busy}>
                            {orderStatuses.map((status) => <option key={status} value={status}>{status.replaceAll("_", " ")}</option>)}
                          </select>
                        </label>
                        <span className="admin-muted">Invoices: {order.invoices.map((invoice) => invoice.invoiceNumber).join(", ") || "none"}</span>
                      </div>
                      <label className="admin-inline-field admin-notes-field">
                        Internal note
                        <textarea
                          rows={2}
                          value={orderNotes[order.id] ?? ""}
                          onChange={(event) => setOrderNotes((current) => ({ ...current, [order.id]: event.target.value }))}
                        />
                      </label>
                      <button type="button" className="admin-secondary-button" onClick={() => void updateOrder(order)} disabled={busy}>Save order note</button>
                    </article>
                  )}
                />
              )}

              {activeTab === "invoices" && (
                <RecordList
                  empty="Invoices are created when a quote is accepted or checkout completes."
                  items={data.invoices.filter((inv) => !recordFilter.trim() || `${inv.invoiceNumber} ${inv.clientName} ${inv.clientEmail} ${inv.status}`.toLowerCase().includes(recordFilter.toLowerCase()))}
                  render={(invoice) => (
                    <article className="admin-record" key={invoice.id}>
                      <div className="admin-record-head">
                        <div><span className="admin-reference">{invoice.invoiceNumber}</span><StatusPill value={invoice.status} /></div>
                        {invoice.dueDate && <time>Due {dateLabel(invoice.dueDate)}</time>}
                      </div>
                      <h2>{invoice.clientName}</h2>
                      <a className="admin-contact-link" href={`mailto:${invoice.clientEmail}`}>{invoice.clientEmail}</a>
                      <p>{money(invoice.amountPaid, invoice.currency)} paid of {money(invoice.amountDue, invoice.currency)}</p>
                      {["ISSUED", "PARTIALLY_PAID", "OVERDUE"].includes(invoice.status) && (
                        <button type="button" className="admin-primary-button" onClick={() => void createPaymentLink(invoice)} disabled={busy}>
                          Create Paystack payment link
                        </button>
                      )}
                      {invoice.payments.map((payment) => <div className="admin-sub-record" key={payment.id}><span>{payment.provider} · {payment.reference}</span><StatusPill value={payment.status} /></div>)}
                    </article>
                  )}
                />
              )}

              {activeTab === "payments" && (
                <RecordList
                  empty="Payment attempts will appear here."
                  items={data.payments.filter((p) => !recordFilter.trim() || `${p.reference} ${p.provider} ${p.status} ${p.invoice?.clientEmail ?? ""}`.toLowerCase().includes(recordFilter.toLowerCase()))}
                  render={(payment) => (
                    <article className="admin-record" key={payment.id}>
                      <div className="admin-record-head">
                        <div><span className="admin-reference">{payment.reference}</span><StatusPill value={payment.status} /></div>
                        <time>{dateLabel(payment.createdAt)}</time>
                      </div>
                      <h2>{money(payment.amount, payment.currency)} · {payment.provider}</h2>
                      <p>{payment.invoice?.invoiceNumber || payment.order?.orderNumber || "Invoice/order reference unavailable"} · {payment.invoice?.clientEmail || ""}</p>
                      {payment.proofUrl && <a className="admin-contact-link" href={payment.proofUrl} target="_blank" rel="noopener noreferrer">Open transfer proof ↗</a>}
                      <div className="admin-record-actions">
                        {payment.provider === "MANUAL" && !["SUCCESS", "REFUNDED"].includes(payment.status) && (
                          <button type="button" className="admin-secondary-button" onClick={() => void verifyManualPayment(payment)} disabled={busy}>Confirm bank transfer</button>
                        )}
                        {payment.status === "SUCCESS" && (
                          <button type="button" className="catalog-delete-button" onClick={() => void refundPayment(payment)} disabled={busy}>Refund payment</button>
                        )}
                      </div>
                    </article>
                  )}
                />
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function Metric({ label, value, detail }: { label: string; value: string | number; detail?: string }) {
  return <article className="admin-metric"><span>{label}</span><strong>{value}</strong>{detail && <small>{detail}</small>}</article>;
}

function SummaryCard({ title, count, onClick }: { title: string; count: number; onClick: () => void }) {
  return <button type="button" className="admin-summary-card" onClick={onClick}><span>{title}</span><strong>{count}</strong><small>Open records →</small></button>;
}

function RecordList<T>({
  items,
  empty,
  render,
}: {
  items: T[];
  empty: string;
  render: (item: T) => React.ReactNode;
}) {
  if (items.length === 0) return <div className="admin-empty">{empty}</div>;
  return <div className="admin-record-list">{items.map(render)}</div>;
}
