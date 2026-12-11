"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type VerifiedCertificate = {
  id: string;
  certificateCode: string;
  issuedAt: string;
  user: {
    username: string;
    profile?: { firstName?: string | null; lastName?: string | null } | null;
  };
  course: {
    title: string;
    track: string;
    level: string;
  };
};

export function CertificateVerifier({ initialCode = "" }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<VerifiedCertificate | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const verifyCode = useCallback(async (targetCode: string) => {
    const cleaned = targetCode.trim().toUpperCase();
    if (!cleaned) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const certificate = await apiRequest<VerifiedCertificate>(
        `/learning/certificates/verify/${encodeURIComponent(cleaned)}`,
      );
      setResult(certificate);
    } catch {
      setError(`No valid Future Tech Academy certificate matches "${cleaned}".`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode.trim()) {
      void verifyCode(initialCode);
    }
  }, [initialCode, verifyCode]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyCode(code);
  }

  const holderName = result
    ? [result.user.profile?.firstName, result.user.profile?.lastName]
        .filter(Boolean)
        .join(" ") || result.user.username
    : "";

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>FUTURE TECH ACADEMY</span>
        </Link>
        <nav aria-label="Verification navigation">
          <Link href="/">Home</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/articles">Journal</Link>
          <Link href="/account">Account</Link>
        </nav>
      </header>

      <div className="commerce-shell journal-detail-shell">
        <p className="commerce-eyebrow">CREDENTIAL VERIFICATION</p>
        <h1 className="commerce-title">Verify a Future Tech Academy certificate.</h1>

        <form className="verify-form" onSubmit={onSubmit}>
          <label className="commerce-search">
            <span className="sr-only">Certificate code</span>
            <input
              type="text"
              placeholder="Enter certificate code (e.g. RIC-CERT-A1B2C3D4)"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
            />
          </label>
          <button className="commerce-button" type="submit" disabled={loading}>
            {loading ? "Verifying…" : "Verify certificate"}
          </button>
        </form>

        {error && (
          <div className="commerce-error" role="alert" style={{ marginTop: 20 }}>
            {error}
          </div>
        )}

        {result && (
          <section className="verify-result-card" aria-live="polite">
            <p className="commerce-eyebrow">VERIFIED CREDENTIAL</p>
            <h2>{result.course.title}</h2>
            <dl className="verify-meta-grid">
              <div>
                <dt>Recipient</dt>
                <dd>{holderName}</dd>
              </div>
              <div>
                <dt>Certificate Code</dt>
                <dd><code>{result.certificateCode}</code></dd>
              </div>
              <div>
                <dt>Track &amp; Level</dt>
                <dd>{result.course.track} · {result.course.level}</dd>
              </div>
              <div>
                <dt>Issued On</dt>
                <dd>
                  {new Date(result.issuedAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </dd>
              </div>
            </dl>
          </section>
        )}
      </div>
    </main>
  );
}
