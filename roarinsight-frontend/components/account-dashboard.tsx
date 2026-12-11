"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Currency, formatPrice } from "@/lib/api";
import { CustomerApiError, customerRequest } from "@/lib/customer-api";
import { IntegratedProductGrid } from "@/components/integrated-products";

type AccountProfile = {
  firstName: string;
  lastName: string;
  avatar?: string | null;
  bio?: string | null;
  timezone?: string | null;
  country?: string | null;
  city?: string | null;
};

type UserSession = {
  id: string;
  userAgent?: string | null;
  ipAddress?: string | null;
  lastUsedAt?: string | null;
  expiresAt: string;
  createdAt: string;
};

type UserNotification = {
  id: string;
  title: string;
  body: string;
  type: string;
  status: string;
  createdAt: string;
};

type AccountUser = {
  id: string;
  email: string;
  username: string;
  phone?: string | null;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  roles: string[];
  profile?: AccountProfile | null;
};

type Enrollment = {
  id: string;
  status: string;
  progressPercent: number;
  enrolledAt: string;
  completedAt?: string | null;
  course: { id: string; slug: string; title: string; track: string; level: string };
  certificate?: { certificateCode: string; issuedAt: string } | null;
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
};

type Invoice = {
  id: string;
  invoiceNumber: string;
  currency: Currency;
  amountDue: number;
  amountPaid: number;
  status: string;
};

type Quote = {
  id: string;
  quoteNumber: string;
  status: string;
};

type PurchasedProductFile = {
  id: string;
  filename: string;
  version: string;
  product: { title: string };
};

function ProductDownloads() {
  const [files, setFiles] = useState<PurchasedProductFile[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    customerRequest<PurchasedProductFile[]>("commerce/products/files/mine")
      .then((result) => {
        if (active) setFiles(result);
      })
      .catch(() => {
        if (active) setError("Purchased downloads could not be loaded.");
      });
    return () => { active = false; };
  }, []);

  async function download(fileId: string) {
    setError("");
    try {
      const result = await customerRequest<{ url: string }>(
        `commerce/products/files/${encodeURIComponent(fileId)}/download`,
      );
      window.location.assign(result.url);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Download could not be started.");
    }
  }

  if (!files.length && !error) return null;
  return (
    <div className="portal-downloads">
      <h3>Your purchased downloads</h3>
      {error && <p className="commerce-error" role="alert">{error}</p>}
      {files.map((file) => (
        <div className="portal-order-meta" key={file.id}>
          <span>{file.product.title} · {file.filename} · v{file.version}</span>
          <button className="commerce-link-button" type="button" onClick={() => void download(file.id)}>Download securely</button>
        </div>
      ))}
    </div>
  );
}

type ProfileFields = {
  firstName: string;
  lastName: string;
  bio: string;
  timezone: string;
  country: string;
  city: string;
};

function dateLabel(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function titleCase(value: string) {
  return value
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function roleDescription(roles: string[]) {
  if (roles.includes("INSTRUCTOR")) {
    return {
      eyebrow: "FUTURE TECH ACADEMY",
      title: "Teach, guide, and grow your courses.",
      description: "Manage your course content, follow learner submissions, and keep your teaching work in one place.",
    };
  }
  if (roles.includes("AUTHOR")) {
    return {
      eyebrow: "ROARINSIGHT JOURNAL",
      title: "Shape your next story.",
      description: "Draft, update, and publish your articles from a dedicated writing workspace.",
    };
  }
  if (roles.includes("STUDENT")) {
    return {
      eyebrow: "FUTURE TECH ACADEMY",
      title: "Keep building your next skill.",
      description: "Pick up where you left off, track your progress, and keep your learning resources together.",
    };
  }
  if (roles.includes("CUSTOMER")) {
    return {
      eyebrow: "YOUR ROARINSIGHT WORKSPACE",
      title: "Your projects, purchases, and billing.",
      description: "A clear view of your orders, quotes, invoices, and the work you have in progress with RoarInsightCorp.",
    };
  }
  return {
    eyebrow: "YOUR ROARINSIGHT ACCOUNT",
    title: "A practical home for your account.",
    description: "Manage your profile and security, explore practical technology learning, and find the right next step.",
  };
}

function requestError(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

export function AccountDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<AccountUser | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [avatarUrl, setAvatarUrl] = useState("");
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [profileFields, setProfileFields] = useState<ProfileFields>({
    firstName: "",
    lastName: "",
    bio: "",
    timezone: "",
    country: "",
    city: "",
  });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [error, setError] = useState("");
  const [learningError, setLearningError] = useState("");
  const [commerceError, setCommerceError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    setLearningError("");
    setCommerceError("");
    setSignedOut(false);

    try {
      const currentUser = await customerRequest<AccountUser>("users/me");
      setUser(currentUser);
      setProfileFields({
        firstName: currentUser.profile?.firstName ?? "",
        lastName: currentUser.profile?.lastName ?? "",
        bio: currentUser.profile?.bio ?? "",
        timezone: currentUser.profile?.timezone ?? "",
        country: currentUser.profile?.country ?? "",
        city: currentUser.profile?.city ?? "",
      });
      setAvatarUrl(currentUser.profile?.avatar ?? "");
    } catch (requestFailure) {
      if (requestFailure instanceof CustomerApiError && requestFailure.status === 401) {
        setSignedOut(true);
      } else {
        setError(requestError(requestFailure, "Your account could not be loaded."));
      }
      setLoading(false);
      return;
    }

    const [learningResult, ordersResult, invoicesResult, quotesResult, sessionsResult, notificationsResult] =
      await Promise.allSettled([
        customerRequest<Enrollment[]>("learning/enrollments/mine"),
        customerRequest<Order[]>("commerce/orders/mine"),
        customerRequest<Invoice[]>("commerce/invoices/mine"),
        customerRequest<Quote[]>("commerce/quotes/mine"),
        customerRequest<UserSession[]>("users/me/sessions"),
        customerRequest<UserNotification[]>("operations/notifications"),
      ]);
    if (sessionsResult.status === "fulfilled") {
      setSessions(sessionsResult.value);
    }
    if (notificationsResult.status === "fulfilled") {
      setNotifications(notificationsResult.value);
    }

    if (learningResult.status === "fulfilled") {
      setEnrollments(learningResult.value);
    } else {
      setLearningError(requestError(learningResult.reason, "Learning records could not be loaded."));
    }
    if (ordersResult.status === "fulfilled") {
      setOrders(ordersResult.value);
    }
    if (invoicesResult.status === "fulfilled") {
      setInvoices(invoicesResult.value);
    }
    if (quotesResult.status === "fulfilled") {
      setQuotes(quotesResult.value);
    }
    const commerceFailure = [ordersResult, invoicesResult, quotesResult].find(
      (result) => result.status === "rejected",
    );
    if (commerceFailure?.status === "rejected") {
      setCommerceError(requestError(commerceFailure.reason, "Commerce records could not be loaded."));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingProfile(true);
    setError("");
    setNotice("");
    try {
      const profile = await customerRequest<AccountProfile>("users/me/profile", {
        method: "PATCH",
        body: JSON.stringify({
          firstName: profileFields.firstName.trim(),
          lastName: profileFields.lastName.trim(),
          bio: profileFields.bio.trim(),
          timezone: profileFields.timezone.trim(),
          country: profileFields.country.trim(),
          city: profileFields.city.trim(),
        }),
      });
      setUser((currentUser) =>
        currentUser ? { ...currentUser, profile } : currentUser,
      );
      setNotice("Your profile has been updated.");
    } catch (requestFailure) {
      setError(requestError(requestFailure, "Your profile could not be saved."));
    } finally {
      setSavingProfile(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setError("");
    try {
      await customerRequest("logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch (requestFailure) {
      setError(requestError(requestFailure, "Sign-out could not be confirmed."));
      setSigningOut(false);
    }
  }

  async function signOutAllDevices() {
    setSigningOut(true);
    setError("");
    try {
      await customerRequest("logout-all", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch (requestFailure) {
      setError(requestError(requestFailure, "Could not sign out of all sessions."));
      setSigningOut(false);
    }
  }

  async function revokeSession(sessionId: string) {
    setError("");
    try {
      await customerRequest(`users/me/sessions/${encodeURIComponent(sessionId)}`, {
        method: "DELETE",
      });
      setSessions((current) => current.filter((item) => item.id !== sessionId));
      setNotice("Session revoked.");
    } catch (requestFailure) {
      setError(requestError(requestFailure, "Could not revoke session."));
    }
  }

  async function markNotificationRead(notificationId: string) {
    try {
      await customerRequest(`operations/notifications/${encodeURIComponent(notificationId)}/read`, {
        method: "PATCH",
      });
      setNotifications((current) =>
        current.map((item) =>
          item.id === notificationId ? { ...item, status: "READ" } : item,
        ),
      );
    } catch {
      // Non-critical
    }
  }

  async function saveAvatar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!avatarUrl.trim()) return;
    setSavingAvatar(true);
    setError("");
    setNotice("");
    try {
      await customerRequest("users/me/avatar", {
        method: "PATCH",
        body: JSON.stringify({ avatar: avatarUrl.trim() }),
      });
      setNotice("Avatar updated.");
      await loadDashboard();
    } catch (requestFailure) {
      setError(requestError(requestFailure, "Avatar could not be saved."));
    } finally {
      setSavingAvatar(false);
    }
  }

  const roles = user?.roles ?? [];
  const description = roleDescription(roles);
  const isStudent = roles.includes("STUDENT") || enrollments.length > 0;
  const isInstructor = roles.includes("INSTRUCTOR");
  const isAuthor = roles.includes("AUTHOR");
  const isStaff = roles.some((role) =>
    ["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(role),
  );
  const averageProgress = enrollments.length
    ? Math.round(
        enrollments.reduce((total, enrollment) => total + enrollment.progressPercent, 0) /
          enrollments.length,
      )
    : 0;
  const certificates = enrollments.filter((enrollment) => enrollment.certificate);
  const openInvoices = invoices.filter(
    (invoice) => invoice.amountDue > invoice.amountPaid && !["CANCELLED", "DRAFT"].includes(invoice.status),
  );

  return (
    <main className="portal-page">
      <header className="portal-header">
        <Link className="portal-brand" href="/">
          <span className="portal-brand-mark" aria-hidden="true">R</span>
          <span>RoarInsightCorp<small>YOUR ACCOUNT</small></span>
        </Link>
        <nav className="portal-nav" aria-label="Account navigation">
          <Link href="/">Home</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/shop">Digital shop</Link>
          <Link href="/account/commerce">Orders & billing</Link>
          <Link href="/products">More tools</Link>
          {isInstructor && <Link href="/instructor">Instructor studio</Link>}
          {isAuthor && <Link href="/author">Author studio</Link>}
          {isStaff && <Link href="/admin">Management</Link>}
        </nav>
      </header>

      <div className="portal-shell">
        {loading ? (
          <div className="portal-loading" role="status">Loading your workspace…</div>
        ) : signedOut ? (
          <section className="portal-empty">
            <p className="portal-eyebrow">YOUR ACCOUNT</p>
            <h1>Sign in to continue.</h1>
            <p>Your learning, purchases, and profile are available after you sign in.</p>
            <Link className="commerce-button" href="/login">Sign in</Link>
          </section>
        ) : user ? (
          <>
            <section className="portal-hero">
              <div>
                <p className="portal-eyebrow">{description.eyebrow}</p>
                <h1>{description.title}</h1>
                <p>{description.description}</p>
              </div>
              <div className="portal-hero-user">
                <span className="portal-avatar" aria-hidden="true">
                  {user.profile?.avatar ? (
                    <img src={user.profile.avatar} alt="" style={{ width: "100%", height: "100%", borderRadius: "inherit", objectFit: "cover" }} />
                  ) : (
                    (user.profile?.firstName?.[0] ?? user.username[0] ?? "R").toUpperCase()
                  )}
                </span>
                <div>
                  <strong>{user.profile?.firstName || user.username}</strong>
                  <span>{user.email}</span>
                  <span className="portal-role">{roles.map(titleCase).join(" · ") || "Member"}</span>
                </div>
              </div>
            </section>

            {error && <p className="commerce-error" role="alert">{error}</p>}
            {notice && <p className="commerce-message" role="status">{notice}</p>}

            <section className="portal-stat-grid" aria-label="Account summary">
              {isStudent ? (
                <>
                  <SummaryCard label="Enrolled courses" value={loading ? "—" : String(enrollments.length)} detail="Your learning library" />
                  <SummaryCard label="Average progress" value={enrollments.length ? `${averageProgress}%` : "—"} detail="Across enrolled courses" />
                  <SummaryCard label="Certificates" value={String(certificates.length)} detail="Earned and ready to verify" />
                </>
              ) : (
                <>
                  <SummaryCard label="Orders" value={String(orders.length)} detail="Products and services" />
                  <SummaryCard label="Open invoices" value={String(openInvoices.length)} detail="Balances that may need attention" />
                  <SummaryCard label="Quotes" value={String(quotes.length)} detail="Your solution proposals" />
                </>
              )}
            </section>

            {isStudent && (
              <section className="portal-section" aria-labelledby="portal-learning-heading">
                <div className="portal-section-heading">
                  <div>
                    <p className="portal-eyebrow">LEARNING</p>
                    <h2 id="portal-learning-heading">Your courses</h2>
                  </div>
                  <Link className="portal-inline-link" href="/academy">Explore the Academy <span aria-hidden="true">↗</span></Link>
                </div>
                {learningError && <p className="commerce-error" role="alert">{learningError}</p>}
                {loading ? (
                  <div className="portal-empty">Loading your learning records…</div>
                ) : enrollments.length ? (
                  <div className="portal-course-list">
                    {enrollments.map((enrollment) => (
                      <article className="portal-course-card" key={enrollment.id}>
                        <div className="portal-course-copy">
                          <span className="portal-course-track">{enrollment.course.track} · {titleCase(enrollment.course.level)}</span>
                          <h3>{enrollment.course.title}</h3>
                          <p>Enrolled {dateLabel(enrollment.enrolledAt)}</p>
                        </div>
                        <div className="portal-progress">
                          <div className="portal-progress-label">
                            <span>Course progress</span>
                            <strong>{enrollment.progressPercent}%</strong>
                          </div>
                          <div className="portal-progress-track" role="progressbar" aria-valuenow={enrollment.progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label={`${enrollment.course.title} progress`}>
                            <span style={{ width: `${Math.min(100, Math.max(0, enrollment.progressPercent))}%` }} />
                          </div>
                        </div>
                        <div className="portal-course-actions">
                          <Link className="commerce-button" href={`/academy/${encodeURIComponent(enrollment.course.slug)}/learn`}>
                            {enrollment.progressPercent >= 100 ? "Review course" : "Continue learning"}
                          </Link>
                          {enrollment.certificate && (
                            <span className="portal-certificate">Certificate · {enrollment.certificate.certificateCode}</span>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="portal-empty">
                    <p>You are not enrolled in a course yet.</p>
                    <Link className="commerce-button" href="/academy">Explore practical courses</Link>
                  </div>
                )}
              </section>
            )}

            <section className="portal-section" aria-labelledby="portal-tools-heading">
              <div className="portal-section-heading">
                <div>
                  <p className="portal-eyebrow">MORE TOOLS</p>
                  <h2 id="portal-tools-heading">Everything connected to your account</h2>
                </div>
                <Link className="portal-inline-link" href="/products">
                  View all products <span aria-hidden="true">↗</span>
                </Link>
              </div>
              <IntegratedProductGrid compact />
            </section>

            <section className="portal-section" aria-labelledby="portal-commerce-heading">
              <div className="portal-section-heading">
                <div>
                  <p className="portal-eyebrow">YOUR BUSINESS WITH ROARINSIGHT</p>
                  <h2 id="portal-commerce-heading">Purchases & billing</h2>
                </div>
                <Link className="portal-inline-link" href="/account/commerce">Manage quotes and invoices <span aria-hidden="true">↗</span></Link>
              </div>
              {commerceError && <p className="commerce-error" role="alert">{commerceError}</p>}
              {loading ? (
                <div className="portal-empty">Loading your orders…</div>
              ) : orders.length ? (
                <div className="portal-order-list">
                  {orders.slice(0, 3).map((order) => (
                    <article className="portal-order-card" key={order.id}>
                      <div className="portal-order-heading">
                        <div>
                          <span>{order.orderNumber}</span>
                          <h3>{order.items.map((item) => item.title).join(", ") || "RoarInsight order"}</h3>
                        </div>
                        <strong>{formatPrice(order.total, order.currency)}</strong>
                      </div>
                      <div className="portal-order-meta">
                        <span>{dateLabel(order.createdAt)}</span>
                        <span>Payment · {titleCase(order.paymentStatus)}</span>
                        <span>Fulfilment · {titleCase(order.orderStatus)}</span>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="portal-empty portal-empty-inline">
                  <p>No orders are linked to this account yet.</p>
                  <div className="portal-empty-actions">
                    <Link className="portal-inline-link" href="/shop">Browse digital products <span aria-hidden="true">↗</span></Link>
                    <Link className="portal-inline-link" href="/#configure">Plan a solution <span aria-hidden="true">↗</span></Link>
                  </div>
                </div>
              )}
              <ProductDownloads />
              {openInvoices.length > 0 && (
                <p className="portal-billing-note">
                  {openInvoices.length} invoice{openInvoices.length === 1 ? "" : "s"} need{openInvoices.length === 1 ? "s" : ""} attention.{" "}
                  <Link href="/account/commerce">Review balances and payment history</Link>
                </p>
              )}
            </section>

            <section className="portal-section portal-account-section" aria-labelledby="portal-profile-heading">
              <div className="portal-section-heading">
                <div>
                  <p className="portal-eyebrow">PROFILE & SECURITY</p>
                  <h2 id="portal-profile-heading">Your account details</h2>
                </div>
              </div>
              <div className="portal-account-grid">
                <div className="portal-identity-card">
                  <div className="portal-detail-row"><span>Sign-in email</span><strong>{user.email}</strong></div>
                  <div className="portal-detail-row"><span>Email status</span><strong>{user.emailVerified ? "Verified" : "Not verified"}</strong></div>
                  <div className="portal-detail-row"><span>Account status</span><strong>{titleCase(user.status)}</strong></div>
                  <div className="portal-detail-row"><span>Member since</span><strong>{dateLabel(user.createdAt)}</strong></div>
                  {user.phone && <div className="portal-detail-row"><span>Phone</span><strong>{user.phone}</strong></div>}
                  <Link className="portal-inline-link" href="/change-password">Change password <span aria-hidden="true">↗</span></Link>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                    <button className="auth-quiet-button" type="button" onClick={() => void signOut()} disabled={signingOut}>
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                    <button className="auth-quiet-button" type="button" onClick={() => void signOutAllDevices()} disabled={signingOut}>
                      Sign out all devices
                    </button>
                  </div>
                </div>

                <details className="portal-profile-editor">
                  <summary>Edit your profile &amp; avatar</summary>
                  <form className="portal-profile-form" onSubmit={(event) => void saveAvatar(event)} style={{ marginBottom: 14 }}>
                    <label>
                      Avatar image URL
                      <input type="url" placeholder="https://..." value={avatarUrl} onChange={(event) => setAvatarUrl(event.target.value)} required />
                    </label>
                    <button className="admin-secondary-button" type="submit" disabled={savingAvatar}>
                      {savingAvatar ? "Updating…" : "Update avatar"}
                    </button>
                  </form>
                  <form className="portal-profile-form" onSubmit={(event) => void saveProfile(event)}>
                    <div className="portal-form-row">
                      <label>First name<input required autoComplete="given-name" value={profileFields.firstName} onChange={(event) => setProfileFields((current) => ({ ...current, firstName: event.target.value }))} /></label>
                      <label>Last name<input required autoComplete="family-name" value={profileFields.lastName} onChange={(event) => setProfileFields((current) => ({ ...current, lastName: event.target.value }))} /></label>
                    </div>
                    <label>About you<textarea rows={4} maxLength={1000} value={profileFields.bio} onChange={(event) => setProfileFields((current) => ({ ...current, bio: event.target.value }))} /></label>
                    <div className="portal-form-row">
                      <label>City<input autoComplete="address-level2" value={profileFields.city} onChange={(event) => setProfileFields((current) => ({ ...current, city: event.target.value }))} /></label>
                      <label>Country<input autoComplete="country-name" value={profileFields.country} onChange={(event) => setProfileFields((current) => ({ ...current, country: event.target.value }))} /></label>
                    </div>
                    <label>Time zone<input placeholder="e.g. Africa/Lagos" value={profileFields.timezone} onChange={(event) => setProfileFields((current) => ({ ...current, timezone: event.target.value }))} /></label>
                    <button className="commerce-button" type="submit" disabled={savingProfile}>
                      {savingProfile ? "Saving…" : "Save profile"}
                    </button>
                  </form>
                </details>
              </div>
            </section>

            <section className="portal-section" aria-labelledby="portal-notifications-heading">
              <div className="portal-section-heading">
                <div>
                  <p className="portal-eyebrow">INBOX</p>
                  <h2 id="portal-notifications-heading">
                    Notifications ({notifications.filter((n) => n.status !== "READ").length} unread)
                  </h2>
                </div>
              </div>
              {notifications.length === 0 ? (
                <div className="portal-empty portal-empty-inline">
                  <p>No notifications yet. Updates about quotes, payments, and courses appear here.</p>
                </div>
              ) : (
                <div className="portal-order-list">
                  {notifications.slice(0, 12).map((item) => (
                    <article className="portal-order-card" key={item.id}>
                      <div className="portal-order-heading">
                        <div>
                          <span>{item.type.replaceAll("_", " ")} · {dateLabel(item.createdAt)}</span>
                          <h3>{item.title}</h3>
                        </div>
                        {item.status !== "READ" ? (
                          <button
                            type="button"
                            className="commerce-link-button"
                            onClick={() => void markNotificationRead(item.id)}
                          >
                            Mark read
                          </button>
                        ) : (
                          <small className="admin-muted">Read</small>
                        )}
                      </div>
                      <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--muted)" }}>{item.body}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="portal-section" aria-labelledby="portal-sessions-heading">
              <div className="portal-section-heading">
                <div>
                  <p className="portal-eyebrow">ACTIVE SESSIONS</p>
                  <h2 id="portal-sessions-heading">Signed-in devices ({sessions.length})</h2>
                </div>
              </div>
              {sessions.length === 0 ? (
                <div className="portal-empty portal-empty-inline">
                  <p>No active session records returned.</p>
                </div>
              ) : (
                <div className="portal-order-list">
                  {sessions.map((item) => (
                    <article className="portal-order-card" key={item.id}>
                      <div className="portal-order-heading">
                        <div>
                          <span>{item.ipAddress || "Unknown IP"} · Expires {dateLabel(item.expiresAt)}</span>
                          <h3>{item.userAgent ? item.userAgent.slice(0, 80) : "Browser session"}</h3>
                        </div>
                        <button
                          type="button"
                          className="commerce-link-button"
                          onClick={() => void revokeSession(item.id)}
                        >
                          Revoke
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>

            <footer className="portal-footer">
              <span>Practical technology, built around real problems.</span>
              <button className="portal-refresh" type="button" onClick={() => void loadDashboard()} disabled={loading}>
                {loading ? "Refreshing…" : "Refresh workspace"}
              </button>
            </footer>
          </>
        ) : (
          <section className="portal-empty">
            <p className="portal-eyebrow">YOUR ACCOUNT</p>
            <h1>We could not load your workspace.</h1>
            <button className="commerce-button" type="button" onClick={() => void loadDashboard()}>Try again</button>
          </section>
        )}
      </div>
    </main>
  );
}

function SummaryCard({ label, value, detail }: { label: string; value: string; detail: string }) {
  return (
    <article className="portal-stat-card">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}
