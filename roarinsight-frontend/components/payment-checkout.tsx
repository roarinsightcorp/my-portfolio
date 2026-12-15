"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, Currency, formatPrice } from "@/lib/api";
import { trackAnalyticsAction } from "@/lib/analytics";

type InvoicePaymentView = {
  invoiceNumber: string;
  currency: Currency;
  amountDue: number;
  amountPaid: number;
  amountRemaining: number;
  status: string;
  lineItems: unknown;
  dueDate?: string | null;
  installmentMonths: number;
  installmentPlanLocked: boolean;
  installmentPlans: {
    months: number;
    minimumPayment: number;
    nextPaymentDueAt: string | null;
  }[];
  paymentProviders: { provider: string; label: string; isDefault: boolean }[];
  defaultProvider?: string;
};

type PaymentResult = {
  reference: string;
  status: string;
  amount: number;
  currency: Currency;
};

function invoiceItems(value: unknown): { title?: string; quantity?: number; unitPrice?: number }[] {
  if (!Array.isArray(value)) return [];
  return value.filter(
    (item): item is { title?: string; quantity?: number; unitPrice?: number } =>
      Boolean(item) && typeof item === "object",
  );
}

export function PaymentCheckout({ token }: { token: string }) {
  const [invoice, setInvoice] = useState<InvoicePaymentView | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selectedMonths, setSelectedMonths] = useState(1);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      const reference = new URLSearchParams(window.location.search).get("reference");
      if (reference) {
        try {
          const result = await apiRequest<PaymentResult>(
            `/commerce/payment-links/${encodeURIComponent(token)}/verify/${encodeURIComponent(reference)}`,
            { method: "POST" },
          );
          if (result.status === "SUCCESS" && active) {
            trackAnalyticsAction("PAYMENT_COMPLETED", { amount: result.amount, currency: result.currency });
            setMessage("Payment confirmed. Thank you.");
          }
        } catch (verificationError) {
          if (active) {
            setMessage(
              verificationError instanceof Error
                ? verificationError.message
                : "Payment is not confirmed yet. You can retry checking shortly.",
            );
          }
        } finally {
          window.history.replaceState({}, "", window.location.pathname);
        }
      }

      try {
        const result = await apiRequest<InvoicePaymentView>(
          `/commerce/payment-links/${encodeURIComponent(token)}`,
        );
        if (active) {
          setInvoice(result);
          setSelectedMonths(result.installmentMonths);
          setSelectedProvider(
            result.defaultProvider ??
              result.paymentProviders.find((provider) => provider.isDefault)?.provider ??
              result.paymentProviders[0]?.provider ??
              "",
          );
          const selectedPlan = result.installmentPlans.find(
            (plan) => plan.months === result.installmentMonths,
          );
          setPaymentAmount(String(selectedPlan?.minimumPayment ?? result.amountRemaining));
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "This payment link is unavailable.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [token]);

  const selectedPlan = invoice?.installmentPlans.find(
    (plan) => plan.months === selectedMonths,
  );
  const enteredPaymentAmount = Number(paymentAmount);
  const canStartPayment = Boolean(
    invoice &&
    selectedProvider &&
    invoice.paymentProviders.some((provider) => provider.provider === selectedProvider) &&
      selectedPlan &&
      Number.isInteger(enteredPaymentAmount) &&
      enteredPaymentAmount >= selectedPlan.minimumPayment &&
      enteredPaymentAmount <= invoice.amountRemaining,
  );

  async function beginPayment() {
    setPaying(true);
    setError("");
    try {
      const amount = Number(paymentAmount);
      if (
        !invoice ||
        !selectedProvider ||
        !selectedPlan ||
        !Number.isInteger(amount) ||
        amount < selectedPlan.minimumPayment ||
        amount > invoice.amountRemaining
      ) {
        throw new Error("Enter an amount within the allowed payment range.");
      }
      const result = await apiRequest<{ authorizationUrl?: string }>(
        `/commerce/payment-links/${encodeURIComponent(token)}/pay`,
        {
          method: "POST",
          body: JSON.stringify({
            installmentMonths: selectedMonths,
            amount,
            provider: selectedProvider,
          }),
        },
      );
      if (!result.authorizationUrl) {
        throw new Error("The payment provider did not return a checkout link.");
      }
      trackAnalyticsAction("CHECKOUT_STARTED", { productType: "invoice", currency: invoice.currency, amount });
      window.location.assign(result.authorizationUrl);
    } catch (paymentError) {
      setError(
        paymentError instanceof Error
          ? paymentError.message
          : "Could not start secure checkout.",
      );
      setPaying(false);
    }
  }

  return (
    <main className="payment-page">
      <Link className="payment-back-link" href="/">← Home</Link>
      <section className="payment-card">
        <span className="admin-kicker">PAYTRAIN · SECURE INVOICE PAYMENT</span>
        <h1>Complete your payment.</h1>
        {loading ? (
          <p className="payment-muted">Loading invoice details…</p>
        ) : error && !invoice ? (
          <p className="admin-alert" role="alert">{error}</p>
        ) : invoice ? (
          <>
            <div className="payment-invoice-head">
              <span>Invoice</span>
              <strong>{invoice.invoiceNumber}</strong>
            </div>
            <ul className="payment-line-items">
              {invoiceItems(invoice.lineItems).map((item, index) => (
                <li key={`${item.title ?? "item"}-${index}`}>
                  <span>{item.title ?? "Invoice item"}{item.quantity ? ` · Qty ${item.quantity}` : ""}</span>
                  {typeof item.unitPrice === "number" && (
                    <strong>{formatPrice(item.unitPrice, invoice.currency)}</strong>
                  )}
                </li>
              ))}
            </ul>
            <div className="payment-total-row">
              <span>Invoice total</span>
              <strong>{formatPrice(invoice.amountDue, invoice.currency)}</strong>
            </div>
            {invoice.amountPaid > 0 && (
              <div className="payment-total-row payment-paid-row">
                <span>Already paid</span>
                <strong>− {formatPrice(invoice.amountPaid, invoice.currency)}</strong>
              </div>
            )}
            <div className="payment-balance">
              <span>Balance due</span>
              <strong>{formatPrice(invoice.amountRemaining, invoice.currency)}</strong>
            </div>
            {invoice.installmentPlans.length > 1 && (
              <fieldset className="payment-plan-options">
                <legend>Choose a payment plan</legend>
                {invoice.installmentPlanLocked && (
                  <p className="payment-plan-lock" role="status">
                    This plan is locked because a payment attempt has already started.
                  </p>
                )}
                {invoice.installmentPlans.map((plan) => (
                  <label
                    className={selectedMonths === plan.months ? "payment-plan-option selected" : "payment-plan-option"}
                    key={plan.months}
                  >
                    <input
                      type="radio"
                      name="payment-plan"
                      value={plan.months}
                      checked={selectedMonths === plan.months}
                      disabled={invoice.installmentPlanLocked && plan.months !== invoice.installmentMonths}
                      onChange={() => {
                        setSelectedMonths(plan.months);
                        setPaymentAmount(String(plan.minimumPayment));
                      }}
                    />
                    <span>
                      <strong>{plan.months === 1 ? "One-off" : `${plan.months} monthly payments`}</strong>
                      <small>
                        {plan.months === 1
                          ? formatPrice(plan.minimumPayment, invoice.currency)
                          : `From ${formatPrice(plan.minimumPayment, invoice.currency)} due now`}
                      </small>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
            {selectedMonths > 1 && (
              <label className="payment-amount-field">
                <span>Amount to pay now</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={selectedPlan?.minimumPayment ?? 1}
                  max={invoice.amountRemaining}
                  step="1"
                  value={paymentAmount}
                  onChange={(event) => setPaymentAmount(event.target.value)}
                  disabled={invoice.installmentPlanLocked && selectedMonths !== invoice.installmentMonths}
                  required
                />
                <small>
                  You can pay more than the scheduled minimum toward future installments.
                  {selectedPlan?.nextPaymentDueAt
                    ? ` Next installment due ${new Date(selectedPlan.nextPaymentDueAt).toLocaleDateString()}.`
                    : ""}
                </small>
              </label>
            )}
            {invoice.paymentProviders.length > 0 ? (
              <label className="payment-amount-field">
                <span>Payment method</span>
                <select
                  value={selectedProvider}
                  onChange={(event) => setSelectedProvider(event.target.value)}
                >
                  {invoice.paymentProviders.map((provider) => (
                    <option key={provider.provider} value={provider.provider}>
                      {provider.label}{provider.isDefault ? " · default" : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <p className="admin-alert" role="alert">No online payment provider is currently configured for this invoice.</p>
            )}
            {message && <p className="admin-notice" role="status">{message}</p>}
            {error && <p className="admin-alert" role="alert">{error}</p>}
            {invoice.amountRemaining > 0 && !["CANCELLED", "PAID"].includes(invoice.status) ? (
              <button className="admin-primary-button payment-button" onClick={beginPayment} disabled={paying || !canStartPayment}>
                {paying
                  ? `Connecting to ${invoice.paymentProviders.find((provider) => provider.provider === selectedProvider)?.label ?? "payment provider"}…`
                  : `Pay ${formatPrice(Number.isInteger(enteredPaymentAmount) ? enteredPaymentAmount : 0, invoice.currency)} securely`}
              </button>
            ) : (
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <p className="payment-success">{invoice.status === "PAID" ? "This invoice is fully paid." : "This invoice is not payable."}</p>
                <button type="button" className="admin-secondary-button" onClick={() => window.print()}>
                  Print / PDF receipt
                </button>
              </div>
            )}
            <p className="payment-note">PayTrain tracks your invoice and plan. Each installment is paid securely through the payment provider you select; RoarInsightCorp does not store your card details.</p>
          </>
        ) : null}
      </section>
    </main>
  );
}
