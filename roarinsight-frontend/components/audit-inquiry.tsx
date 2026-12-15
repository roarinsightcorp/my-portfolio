"use client";

import { FormEvent, useState } from "react";
import { apiRequest } from "@/lib/api";
import { trackAnalyticsAction } from "@/lib/analytics";

type InquiryType =
  | "PROJECT_DISCOVERY"
  | "TRAINING"
  | "PARTNERSHIP"
  | "SUPPORT"
  | "GENERAL";

type Props = {
  defaultType?: InquiryType;
  defaultSubject?: string;
  onSuccess?: () => void;
};

export function AuditInquiryForm({
  defaultType = "PROJECT_DISCOVERY",
  defaultSubject = "Free 15-minute workflow audit",
  onSuccess,
}: Props) {
  const [type, setType] = useState<InquiryType>(defaultType);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [subject, setSubject] = useState(defaultSubject);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submittedRef, setSubmittedRef] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest<{ id?: string }>("/inquiries", {
        method: "POST",
        body: JSON.stringify({
          type,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          company: company.trim() || undefined,
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      setSubmittedRef(result.id || "RECEIVED");
      trackAnalyticsAction("LEAD_SUBMITTED", { inquiryType: type, form: "website" });
      setName("");
      setEmail("");
      setPhone("");
      setCompany("");
      setMessage("");
      onSuccess?.();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Your inquiry could not be submitted right now. Please try again or email info@roarinsightcorp.com.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (submittedRef) {
    return (
      <div className="commerce-message" role="status">
        <strong>Thank you — your request has been received.</strong>
        <p style={{ margin: "8px 0 0" }}>
          Reference: <code>{submittedRef}</code>. Our team will follow up by email with next steps.
        </p>
        <button
          type="button"
          className="commerce-link-button"
          style={{ marginTop: 10 }}
          onClick={() => setSubmittedRef("")}
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <form className="studio-form audit-inquiry-form" onSubmit={(event) => void handleSubmit(event)}>
      <label className="studio-field">
        Inquiry type
        <select value={type} onChange={(event) => setType(event.target.value as InquiryType)}>
          <option value="PROJECT_DISCOVERY">Workflow audit / Project discovery</option>
          <option value="TRAINING">Future Tech Academy / Team training</option>
          <option value="PARTNERSHIP">Partnership</option>
          <option value="SUPPORT">Technical support</option>
          <option value="GENERAL">General inquiry</option>
        </select>
      </label>
      <label className="studio-field">
        Your name
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={2}
          required
        />
      </label>
      <label className="studio-field">
        Email address
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label className="studio-field">
        Phone / WhatsApp (optional)
        <input
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
        />
      </label>
      <label className="studio-field">
        Company or organization (optional)
        <input
          value={company}
          onChange={(event) => setCompany(event.target.value)}
        />
      </label>
      <label className="studio-field">
        Subject
        <input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          minLength={3}
          required
        />
      </label>
      <label className="studio-field wide">
        What bottleneck, workflow, or goal can we help with?
        <textarea
          rows={4}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          minLength={10}
          placeholder="Tell us what you are trying to build, automate, or fix…"
          required
        />
      </label>
      {error && (
        <p className="commerce-error wide" role="alert">
          {error}
        </p>
      )}
      <div className="audit-form-actions wide">
        <button className="admin-primary-button" type="submit" disabled={busy}>
          {busy ? "Sending request…" : "Send request"}
        </button>
        <a className="commerce-text-link" href="mailto:audit@roarinsightcorp.com">
          Or email audit@roarinsightcorp.com directly
        </a>
      </div>
    </form>
  );
}

export function AuditInquiryModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="audit-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="audit-modal-card">
        <div className="audit-modal-head">
          <div>
            <p className="commerce-eyebrow">FREE 15-MINUTE WORKFLOW AUDIT</p>
            <h2 id="audit-modal-title">Tell us what is slowing your team down.</h2>
          </div>
          <button
            type="button"
            className="audit-modal-close"
            aria-label="Close modal"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <AuditInquiryForm />
      </div>
    </div>
  );
}
