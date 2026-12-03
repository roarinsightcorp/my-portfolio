"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest, Currency, formatPrice } from "@/lib/api";

type InvoicePaymentView = {
  invoiceNumber: string;
  currency: Currency;
  amountDue: number;
  amountPaid: number;
  amountRemaining: number;
  status: string;
  lineItems: unknown;
  dueDate?: string | null;
};

type PaymentResult = {
  reference: string;
  status: string;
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
        if (active) setInvoice(result);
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

  async function beginPayment() {
    setPaying(true);
    setError("");
    try {
      const result = await apiRequest<{ authorizationUrl?: string }>(
        `/commerce/payment-links/${encodeURIComponent(token)}/pay`,
        { method: "POST" },
      );
      if (!result.authorizationUrl) {
        throw new Error("Paystack did not return a checkout link.");
      }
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
      <Link className="payment-back-link" href="/">RoarInsightCorp</Link>
      <section className="payment-card">
        <span className="admin-kicker">SECURE INVOICE PAYMENT</span>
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
            {message && <p className="admin-notice" role="status">{message}</p>}
            {error && <p className="admin-alert" role="alert">{error}</p>}
            {invoice.amountRemaining > 0 && !["CANCELLED", "PAID"].includes(invoice.status) ? (
              <button className="admin-primary-button payment-button" onClick={beginPayment} disabled={paying}>
                {paying ? "Connecting to Paystack…" : `Pay ${formatPrice(invoice.amountRemaining, invoice.currency)} securely`}
              </button>
            ) : (
              <p className="payment-success">{invoice.status === "PAID" ? "This invoice is fully paid." : "This invoice is not payable."}</p>
            )}
            <p className="payment-note">Payments are processed by Paystack. RoarInsightCorp does not store your card details.</p>
          </>
        ) : null}
      </section>
    </main>
  );
}
