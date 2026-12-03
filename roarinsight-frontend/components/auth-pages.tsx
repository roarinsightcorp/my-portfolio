"use client";

import { FormEvent, ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type AuthUser = {
  id?: string;
  email?: string;
  username?: string;
  status?: string;
  roles?: string[];
};

type AuthResponse = {
  message?: string | string[];
  user?: AuthUser | null;
  requiresEmailVerification?: boolean;
};

function messageFrom(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string").join(" ");
  }
  return "Something went wrong. Please try again.";
}

async function authRequest(
  route: string,
  method: "GET" | "POST" | "PATCH" = "POST",
  body?: Record<string, string>,
): Promise<AuthResponse> {
  const response = await fetch(`/api/auth/${route}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
    cache: "no-store",
  });

  let payload: AuthResponse;
  try {
    payload = (await response.json()) as AuthResponse;
  } catch {
    throw new Error("The account service returned an invalid response.");
  }
  if (!response.ok) {
    throw new Error(messageFrom(payload.message));
  }
  return payload;
}

function AuthFrame({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="auth-page">
      <Link className="auth-home-link" href="/">
        <span aria-hidden="true">←</span> RoarInsightCorp
      </Link>
      <div className="auth-layout">
        <aside className="auth-visual" aria-hidden="true">
          <div className="auth-visual-mark">
            <span>R</span>
            <i />
            <i />
            <i />
          </div>
          <span className="auth-visual-kicker">TECHNOLOGY · INNOVATION · EDUCATION</span>
          <p>Make room for what&apos;s next.</p>
          <div className="auth-visual-orbit auth-orbit-one" />
          <div className="auth-visual-orbit auth-orbit-two" />
          <div className="auth-visual-chip">RI / ACCOUNT</div>
        </aside>
        <section className="auth-card" aria-labelledby="auth-heading">
          <span className="auth-eyebrow">{eyebrow}</span>
          <h1 id="auth-heading">{title}</h1>
          <p className="auth-description">{description}</p>
          {children}
        </section>
      </div>
    </main>
  );
}

function AuthNotice({
  error,
  success,
}: {
  error?: string;
  success?: string;
}) {
  if (error) {
    return (
      <p className="auth-notice auth-error" role="alert">
        {error}
      </p>
    );
  }
  if (success) {
    return (
      <p className="auth-notice auth-success" role="status">
        {success}
      </p>
    );
  }
  return null;
}

function SubmitButton({
  busy,
  children,
}: {
  busy: boolean;
  children: ReactNode;
}) {
  return (
    <button className="auth-submit" type="submit" disabled={busy}>
      {busy ? "Please wait…" : children}
      <span aria-hidden="true">↗</span>
    </button>
  );
}

export function LoginPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      await authRequest("login", "POST", {
        identifier: String(data.get("identifier") ?? ""),
        password: String(data.get("password") ?? ""),
      });
      router.replace("/account");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Sign-in failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="WELCOME BACK"
      title="Sign in."
      description="Access your RoarInsight account."
    >
      <form className="auth-form" onSubmit={submit}>
        <label>
          Email or username
          <input
            name="identifier"
            autoComplete="username"
            required
            autoFocus
          />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <div className="auth-form-meta">
          <Link href="/forgot-password">Forgot password?</Link>
        </div>
        <AuthNotice error={error} />
        <SubmitButton busy={busy}>Sign in securely</SubmitButton>
      </form>
      <p className="auth-bottom-link">
        New here? <Link href="/register">Create an account</Link>
      </p>
    </AuthFrame>
  );
}

export function RegisterPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    const phone = String(data.get("phone") ?? "").trim();
    try {
      await authRequest("register", "POST", {
        firstName: String(data.get("firstName") ?? ""),
        lastName: String(data.get("lastName") ?? ""),
        username: String(data.get("username") ?? ""),
        email: String(data.get("email") ?? ""),
        ...(phone ? { phone } : {}),
        password: String(data.get("password") ?? ""),
      });
      setSuccess(
        "Account created. Check your email for a verification link before signing in.",
      );
      form.reset();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Account creation failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="GET STARTED"
      title="Create account."
      description="A few details, then you’re ready to go."
    >
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-field-row">
          <label>
            First name
            <input name="firstName" autoComplete="given-name" required />
          </label>
          <label>
            Last name
            <input name="lastName" autoComplete="family-name" required />
          </label>
        </div>
        <label>
          Username
          <input
            name="username"
            autoComplete="username"
            minLength={3}
            pattern="[A-Za-z0-9_.-]+"
            required
          />
        </label>
        <label>
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
          />
        </label>
        <label>
          Phone <span className="auth-optional">(optional)</span>
          <input name="phone" type="tel" autoComplete="tel" />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <AuthNotice error={error} success={success} />
        <SubmitButton busy={busy}>Create account</SubmitButton>
      </form>
      <p className="auth-bottom-link">
        Already registered? <Link href="/login">Sign in</Link>
      </p>
    </AuthFrame>
  );
}

export function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await authRequest("forgot-password", "POST", {
        email: String(data.get("email") ?? ""),
      });
      setSuccess(
        messageFrom(result.message) ||
          "If an account exists, password reset instructions will be sent.",
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not request a password reset.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="ACCOUNT RECOVERY"
      title="Reset password."
      description="We’ll send a secure reset link if the account is registered."
    >
      <form className="auth-form" onSubmit={submit}>
        <label>
          Account email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            autoFocus
          />
        </label>
        <AuthNotice error={error} success={success} />
        <SubmitButton busy={busy}>Send reset link</SubmitButton>
      </form>
      <p className="auth-bottom-link">
        Remembered it? <Link href="/login">Back to sign in</Link>
      </p>
    </AuthFrame>
  );
}

export function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    setToken(url.searchParams.get("token") ?? "");
    if (url.searchParams.has("token")) {
      window.history.replaceState(null, "", url.pathname);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await authRequest("reset-password", "POST", {
        token: String(data.get("token") ?? ""),
        newPassword: String(data.get("newPassword") ?? ""),
      });
      setSuccess(messageFrom(result.message) || "Password reset successfully.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not reset the password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="ACCOUNT RECOVERY"
      title="Choose a new password."
      description="Use a strong password you haven’t used before."
    >
      <form className="auth-form" onSubmit={submit}>
        <label>
          Reset token
          <input
            name="token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            minLength={10}
            required
          />
        </label>
        <label>
          New password
          <input
            name="newPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>
        <AuthNotice error={error} success={success} />
        <SubmitButton busy={busy}>Save new password</SubmitButton>
      </form>
      {success && (
        <p className="auth-bottom-link">
          <Link href="/login">Return to sign in</Link>
        </p>
      )}
    </AuthFrame>
  );
}

export function VerifyEmailPage() {
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const url = new URL(window.location.href);
    setToken(url.searchParams.get("token") ?? "");
    if (url.searchParams.has("token")) {
      window.history.replaceState(null, "", url.pathname);
    }
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const result = await authRequest("verify-email", "POST", {
        token: String(data.get("token") ?? ""),
      });
      setSuccess(messageFrom(result.message) || "Email verified.");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not verify this email address.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="EMAIL VERIFICATION"
      title="Confirm your email."
      description="Open the verification link from your inbox, or paste its token below."
    >
      <form className="auth-form" onSubmit={submit}>
        <label>
          Verification token
          <input
            name="token"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            minLength={10}
            required
            autoFocus
          />
        </label>
        <AuthNotice error={error} success={success} />
        <SubmitButton busy={busy}>Verify email</SubmitButton>
      </form>
      {success && (
        <p className="auth-bottom-link">
          <Link href="/login">Continue to sign in</Link>
        </p>
      )}
    </AuthFrame>
  );
}

export function AccountPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    authRequest("session", "GET")
      .then((result) => {
        if (!active) return;
        if (!result.user) {
          router.replace("/login");
          return;
        }
        setUser(result.user);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load your account.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await authRequest("logout");
      router.replace("/login");
      router.refresh();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not confirm sign-out.",
      );
      setUser(null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="YOUR ACCOUNT"
      title={loading ? "Loading account…" : "Account overview."}
      description="Manage your sign-in details and security."
    >
      {loading ? (
        <div className="auth-loading" aria-label="Loading account" />
      ) : user ? (
        <div className="account-summary">
          <div className="account-avatar" aria-hidden="true">
            {(user.username?.[0] ?? user.email?.[0] ?? "R").toUpperCase()}
          </div>
          <div className="account-identity">
            <strong>{user.username ?? "RoarInsight member"}</strong>
            <span>{user.email}</span>
          </div>
          {user.status && (
            <div className="account-detail">
              <span>Account status</span>
              <strong>{user.status}</strong>
            </div>
          )}
          {user.roles && user.roles.length > 0 && (
            <div className="account-detail">
              <span>Access</span>
              <strong>{user.roles.join(", ")}</strong>
            </div>
          )}
          <Link className="auth-secondary-link" href="/change-password">
            Change password <span aria-hidden="true">↗</span>
          </Link>
          <Link className="auth-secondary-link" href="/account/commerce">
            Quotes, orders & invoices <span aria-hidden="true">↗</span>
          </Link>
          <AuthNotice error={error} />
          <button
            className="auth-quiet-button"
            type="button"
            onClick={signOut}
            disabled={busy}
          >
            {busy ? "Signing out…" : "Sign out"}
          </button>
        </div>
      ) : (
        <div className="auth-form">
          <AuthNotice error={error || "You are signed out."} />
          <Link className="auth-submit auth-submit-link" href="/login">
            Sign in <span aria-hidden="true">↗</span>
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}

export function ChangePasswordPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    authRequest("session", "GET")
      .then((result) => {
        if (!active) return;
        if (!result.user) {
          router.replace("/login");
          return;
        }
        setAuthorized(true);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not verify your session.",
          );
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setBusy(true);
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      const result = await authRequest("change-password", "PATCH", {
        currentPassword: String(data.get("currentPassword") ?? ""),
        newPassword: String(data.get("newPassword") ?? ""),
      });
      setSuccess(messageFrom(result.message) || "Password updated.");
      form.reset();
      window.setTimeout(() => router.replace("/login"), 1200);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not change your password.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthFrame
      eyebrow="ACCOUNT SECURITY"
      title="Change password."
      description="You’ll need to sign in again after updating it."
    >
      {checking ? (
        <div className="auth-loading" aria-label="Checking your session" />
      ) : authorized ? (
        <>
          <form className="auth-form" onSubmit={submit}>
            <label>
              Current password
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <label>
              New password
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </label>
            <AuthNotice error={error} success={success} />
            <SubmitButton busy={busy}>Update password</SubmitButton>
          </form>
          <p className="auth-bottom-link">
            <Link href="/account">Back to account</Link>
          </p>
        </>
      ) : (
        <div className="auth-form">
          <AuthNotice error={error || "Sign in to change your password."} />
          <Link className="auth-submit auth-submit-link" href="/login">
            Sign in <span aria-hidden="true">↗</span>
          </Link>
        </div>
      )}
    </AuthFrame>
  );
}
