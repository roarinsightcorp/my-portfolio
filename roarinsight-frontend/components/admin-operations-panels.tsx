"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

// ============================================================================
// COUPONS MANAGER
// ============================================================================

type CouponRecord = {
  id: string;
  code: string;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT";
  value: number;
  currency?: "NGN" | "USD" | null;
  maxUses?: number | null;
  usedCount: number;
  minimumPurchase?: number | null;
  expiresAt?: string | null;
  isActive: boolean;
};

export function AdminCouponsPanel() {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENTAGE" | "FIXED_AMOUNT">("PERCENTAGE");
  const [value, setValue] = useState("10");
  const [currency, setCurrency] = useState<"" | "NGN" | "USD">("");
  const [maxUses, setMaxUses] = useState("");
  const [minimumPurchase, setMinimumPurchase] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setCoupons(await adminRequest<CouponRecord[]>("commerce/management/coupons"));
    } catch (err) {
      setError(messageOf(err, "Coupons could not load."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createCoupon(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest("commerce/management/coupons", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          value: Number(value),
          currency: currency || undefined,
          maxUses: maxUses ? Number(maxUses) : undefined,
          minimumPurchase: minimumPurchase ? Number(minimumPurchase) : undefined,
          expiresAt: expiresAt || undefined,
        }),
      });
      setCode("");
      setValue("10");
      setMaxUses("");
      setMinimumPurchase("");
      setExpiresAt("");
      setNotice("Coupon created.");
      await load();
    } catch (err) {
      setError(messageOf(err, "Coupon could not be created."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleActive(coupon: CouponRecord) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`commerce/management/coupons/${encodeURIComponent(coupon.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      setNotice(`Coupon ${coupon.code} ${coupon.isActive ? "paused" : "activated"}.`);
      await load();
    } catch (err) {
      setError(messageOf(err, "Coupon could not be updated."));
    } finally {
      setBusy(false);
    }
  }

  async function removeCoupon(coupon: CouponRecord) {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    setBusy(true);
    setError("");
    try {
      await adminRequest(`commerce/management/coupons/${encodeURIComponent(coupon.id)}`, {
        method: "DELETE",
      });
      setNotice(`Coupon ${coupon.code} deleted.`);
      await load();
    } catch (err) {
      setError(messageOf(err, "Coupon could not be deleted."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-view">
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <form className="catalog-editor catalog-form" onSubmit={(event) => void createCoupon(event)}>
        <div className="admin-section-heading wide">
          <h2>Create promo coupon</h2>
        </div>
        <label className="catalog-field">
          Code
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="LAUNCH20" required />
        </label>
        <label className="catalog-field">
          Discount type
          <select value={discountType} onChange={(e) => setDiscountType(e.target.value as "PERCENTAGE" | "FIXED_AMOUNT")}>
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FIXED_AMOUNT">Fixed amount</option>
          </select>
        </label>
        <label className="catalog-field">
          Value
          <input type="number" min={1} value={value} onChange={(e) => setValue(e.target.value)} required />
        </label>
        <label className="catalog-field">
          Currency (optional)
          <select value={currency} onChange={(e) => setCurrency(e.target.value as "" | "NGN" | "USD")}>
            <option value="">Any currency</option>
            <option value="NGN">NGN only</option>
            <option value="USD">USD only</option>
          </select>
        </label>
        <label className="catalog-field">
          Max uses (optional)
          <input type="number" min={1} value={maxUses} onChange={(e) => setMaxUses(e.target.value)} />
        </label>
        <label className="catalog-field">
          Minimum subtotal (optional)
          <input type="number" min={0} value={minimumPurchase} onChange={(e) => setMinimumPurchase(e.target.value)} />
        </label>
        <label className="catalog-field wide">
          Expires at (optional)
          <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
        </label>
        <button className="admin-primary-button" type="submit" disabled={busy}>
          Create coupon
        </button>
      </form>

      {loading ? (
        <div className="admin-empty">Loading coupons…</div>
      ) : coupons.length === 0 ? (
        <div className="admin-empty">No coupons created yet.</div>
      ) : (
        <div className="admin-record-list">
          {coupons.map((coupon) => (
            <article className="admin-record" key={coupon.id}>
              <div className="admin-record-head">
                <div>
                  <span className="admin-reference">{coupon.code}</span>
                  <span className="admin-status">{coupon.isActive ? "ACTIVE" : "INACTIVE"}</span>
                </div>
                <small>
                  Used {coupon.usedCount}{coupon.maxUses ? ` / ${coupon.maxUses}` : ""}
                </small>
              </div>
              <h2>
                {coupon.discountType === "PERCENTAGE"
                  ? `${coupon.value}% off`
                  : `${coupon.value} ${coupon.currency ?? ""} off`}
              </h2>
              <p>
                {coupon.minimumPurchase ? `Min order ${coupon.minimumPurchase} · ` : ""}
                {coupon.expiresAt ? `Expires ${new Date(coupon.expiresAt).toLocaleDateString()}` : "No expiry"}
              </p>
              <div className="admin-record-actions">
                <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void toggleActive(coupon)}>
                  {coupon.isActive ? "Pause" : "Activate"}
                </button>
                <button type="button" className="catalog-delete-button" disabled={busy} onClick={() => void removeCoupon(coupon)}>
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// USERS & RBAC PANEL
// ============================================================================

type AdminUserRow = {
  id: string;
  email: string;
  username: string;
  status: string;
  emailVerified: boolean;
  createdAt: string;
  roles?: { role: { id: string; name: string } }[];
};

type RoleRecord = {
  id: string;
  name: string;
  description?: string | null;
  roleType: string;
  permissions?: { permission: { id: string; resource: string; action: string } }[];
};

type PermissionRecord = {
  id: string;
  resource: string;
  action: string;
  displayName: string;
};

export function AdminUsersRbacPanel() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [search, setSearch] = useState("");
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDesc, setNewRoleDesc] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (query = "") => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page: "1", limit: "50" });
      if (query.trim()) qs.set("search", query.trim());
      const [userRes, roleRes, permRes] = await Promise.all([
        adminRequest<{ data: AdminUserRow[] }>(`users?${qs.toString()}`),
        adminRequest<RoleRecord[]>("users/rbac/roles"),
        adminRequest<PermissionRecord[]>("users/rbac/permissions"),
      ]);
      setUsers(userRes.data ?? []);
      setRoles(roleRes);
      setPermissions(permRes);
      setSelectedRoleId((cur) => cur || roleRes[0]?.id || "");
    } catch (err) {
      setError(messageOf(err, "Users and RBAC records could not load."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("");
  }, [load]);

  async function updateUserStatus(user: AdminUserRow, status: string) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`users/${encodeURIComponent(user.id)}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setNotice(`Updated ${user.username} status to ${status}.`);
      await load(search);
    } catch (err) {
      setError(messageOf(err, "Status update failed."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleUserRole(user: AdminUserRow, roleId: string) {
    const currentRoleIds = (user.roles ?? []).map((item) => item.role.id);
    const nextRoleIds = currentRoleIds.includes(roleId)
      ? currentRoleIds.filter((id) => id !== roleId)
      : [...currentRoleIds, roleId];
    setBusy(true);
    setError("");
    try {
      await adminRequest(`users/${encodeURIComponent(user.id)}/roles`, {
        method: "PATCH",
        body: JSON.stringify({ roleIds: nextRoleIds }),
      });
      setNotice(`Updated roles for ${user.username}.`);
      await load(search);
    } catch (err) {
      setError(messageOf(err, "Role update failed."));
    } finally {
      setBusy(false);
    }
  }

  async function createRole(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminRequest("users/rbac/roles", {
        method: "POST",
        body: JSON.stringify({
          name: newRoleName.trim().toUpperCase(),
          description: newRoleDesc.trim() || undefined,
        }),
      });
      setNewRoleName("");
      setNewRoleDesc("");
      setNotice("Role created.");
      await load(search);
    } catch (err) {
      setError(messageOf(err, "Role could not be created."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleRolePermission(role: RoleRecord, permissionId: string) {
    const currentIds = (role.permissions ?? []).map((item) => item.permission.id);
    const nextIds = currentIds.includes(permissionId)
      ? currentIds.filter((id) => id !== permissionId)
      : [...currentIds, permissionId];
    setBusy(true);
    setError("");
    try {
      await adminRequest(`users/rbac/roles/${encodeURIComponent(role.id)}/permissions`, {
        method: "PATCH",
        body: JSON.stringify({ permissionIds: nextIds }),
      });
      setNotice(`Updated permissions for ${role.name}.`);
      await load(search);
    } catch (err) {
      setError(messageOf(err, "Permissions update failed."));
    } finally {
      setBusy(false);
    }
  }

  const selectedRole = roles.find((role) => role.id === selectedRoleId);

  return (
    <div className="admin-view">
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="catalog-toolbar">
        <form
          style={{ display: "flex", gap: 8, flex: 1 }}
          onSubmit={(e) => {
            e.preventDefault();
            void load(search);
          }}
        >
          <input
            type="search"
            placeholder="Search users by email or username…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minHeight: 36, padding: "6px 10px", border: "1px solid var(--line)", borderRadius: 5 }}
          />
          <button type="submit" className="admin-secondary-button" disabled={loading}>Search</button>
        </form>
      </div>

      {loading ? (
        <div className="admin-empty">Loading users &amp; RBAC…</div>
      ) : (
        <>
          <div className="admin-record-list">
            {users.map((user) => {
              const userRoleIds = new Set((user.roles ?? []).map((item) => item.role.id));
              return (
                <article className="admin-record" key={user.id}>
                  <div className="admin-record-head">
                    <div>
                      <span className="admin-reference">{user.username}</span>
                      <span className="admin-status">{user.status}</span>
                    </div>
                    <small>{user.emailVerified ? "Email verified" : "Unverified"}</small>
                  </div>
                  <h2>{user.email}</h2>
                  <div className="admin-record-actions">
                    <label className="admin-inline-field">
                      Account status
                      <select
                        value={user.status}
                        disabled={busy}
                        onChange={(e) => void updateUserStatus(user, e.target.value)}
                      >
                        {["ACTIVE", "SUSPENDED", "PENDING_VERIFICATION", "LOCKED"].map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="filter-chips" style={{ marginTop: 10 }}>
                    {roles.map((role) => (
                      <button
                        key={role.id}
                        type="button"
                        disabled={busy}
                        className={`filter-chip ${userRoleIds.has(role.id) ? "selected" : ""}`}
                        onClick={() => void toggleUserRole(user, role.id)}
                      >
                        {role.name}
                      </button>
                    ))}
                  </div>
                </article>
              );
            })}
          </div>

          <section className="catalog-editor" style={{ marginTop: 20 }}>
            <div className="admin-section-heading">
              <h2>Roles &amp; Permissions Matrix</h2>
            </div>
            <form className="catalog-form" onSubmit={(e) => void createRole(e)} style={{ marginBottom: 18 }}>
              <label className="catalog-field">
                New role name
                <input value={newRoleName} onChange={(e) => setNewRoleName(e.target.value)} placeholder="OPERATIONS_LEAD" required />
              </label>
              <label className="catalog-field">
                Description
                <input value={newRoleDesc} onChange={(e) => setNewRoleDesc(e.target.value)} placeholder="Optional role description" />
              </label>
              <button className="admin-primary-button" type="submit" disabled={busy}>Create role</button>
            </form>

            <label className="catalog-field" style={{ maxWidth: 320, marginBottom: 14 }}>
              Inspect / edit permissions for role
              <select value={selectedRoleId} onChange={(e) => setSelectedRoleId(e.target.value)}>
                {roles.map((role) => (
                  <option key={role.id} value={role.id}>{role.name}</option>
                ))}
              </select>
            </label>

            {selectedRole && (
              <div className="filter-chips">
                {permissions.map((perm) => {
                  const assigned = (selectedRole.permissions ?? []).some(
                    (item) => item.permission.id === perm.id,
                  );
                  return (
                    <button
                      key={perm.id}
                      type="button"
                      disabled={busy}
                      className={`filter-chip ${assigned ? "selected" : ""}`}
                      onClick={() => void toggleRolePermission(selectedRole, perm.id)}
                      title={perm.displayName}
                    >
                      {perm.resource}.{perm.action}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

// ============================================================================
// CONFIGURATOR & PORTFOLIO CMS PANEL
// ============================================================================

type ManagedSolution = {
  id: string;
  code: string;
  slug: string;
  name: string;
  tagline: string;
  isActive: boolean;
};

type ManagedFeature = {
  id: string;
  slug: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  isActive: boolean;
  category: { id: string; name: string };
};

type ManagedProject = {
  id: string;
  slug: string;
  title: string;
  category: string;
  projectStatus: string;
  evidenceLevel: string;
  summary: string;
  stack: string[];
  featured: boolean;
  published: boolean;
};

export function AdminConfiguratorCmsPanel() {
  const [section, setSection] = useState<"solutions" | "features" | "projects">("projects");
  const [solutions, setSolutions] = useState<ManagedSolution[]>([]);
  const [features, setFeatures] = useState<ManagedFeature[]>([]);
  const [featureCategories, setFeatureCategories] = useState<{ id: string; name: string }[]>([]);
  const [projects, setProjects] = useState<ManagedProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Quick Project create form
  const [projTitle, setProjTitle] = useState("");
  const [projSlug, setProjSlug] = useState("");
  const [projCategory, setProjCategory] = useState("Automation & AI");
  const [projStatus, setProjStatus] = useState("Production");
  const [projEvidence, setProjEvidence] = useState("VERIFIED");
  const [projSummary, setProjSummary] = useState("");
  const [projStack, setProjStack] = useState("Next.js, NestJS, PostgreSQL");

  // Quick Feature create form
  const [featCategoryId, setFeatCategoryId] = useState("");
  const [featName, setFeatName] = useState("");
  const [featSlug, setFeatSlug] = useState("");
  const [featNgn, setFeatNgn] = useState("150000");
  const [featUsd, setFeatUsd] = useState("150");
  const [featIncludes, setFeatIncludes] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [solRes, featRes, projRes] = await Promise.all([
        adminRequest<ManagedSolution[]>("catalog/management/solutions"),
        adminRequest<{ categories: { id: string; name: string }[]; features: ManagedFeature[] }>(
          "catalog/management/features",
        ),
        adminRequest<ManagedProject[]>("content/management/projects"),
      ]);
      setSolutions(solRes);
      setFeatures(featRes.features);
      setFeatureCategories(featRes.categories);
      setFeatCategoryId((cur) => cur || featRes.categories[0]?.id || "");
      setProjects(projRes);
    } catch (err) {
      setError(messageOf(err, "Configurator & showcase records could not load."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createProject(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminRequest("content/projects", {
        method: "POST",
        body: JSON.stringify({
          title: projTitle.trim(),
          slug: projSlug.trim(),
          category: projCategory.trim(),
          projectStatus: projStatus.trim(),
          evidenceLevel: projEvidence,
          summary: projSummary.trim(),
          stack: projStack.split(",").map((s) => s.trim()).filter(Boolean),
          published: true,
        }),
      });
      setProjTitle("");
      setProjSlug("");
      setProjSummary("");
      setNotice("Project showcase created.");
      await load();
    } catch (err) {
      setError(messageOf(err, "Project could not be created."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleProjectPublished(project: ManagedProject) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`content/projects/${encodeURIComponent(project.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ published: !project.published }),
      });
      setNotice(`Project ${project.title} ${project.published ? "unpublished" : "published"}.`);
      await load();
    } catch (err) {
      setError(messageOf(err, "Project could not be updated."));
    } finally {
      setBusy(false);
    }
  }

  async function deleteProject(project: ManagedProject) {
    if (!window.confirm(`Delete project "${project.title}"?`)) return;
    setBusy(true);
    setError("");
    try {
      await adminRequest(`content/projects/${encodeURIComponent(project.id)}`, {
        method: "DELETE",
      });
      setNotice("Project deleted.");
      await load();
    } catch (err) {
      setError(messageOf(err, "Project could not be deleted."));
    } finally {
      setBusy(false);
    }
  }

  async function createFeature(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminRequest("catalog/management/features", {
        method: "POST",
        body: JSON.stringify({
          categoryId: featCategoryId,
          name: featName.trim(),
          slug: featSlug.trim(),
          priceNgn: Number(featNgn),
          priceUsd: Number(featUsd),
          includes: featIncludes.trim(),
        }),
      });
      setFeatName("");
      setFeatSlug("");
      setFeatIncludes("");
      setNotice("Modular catalog feature added.");
      await load();
    } catch (err) {
      setError(messageOf(err, "Feature could not be added."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleSolution(sol: ManagedSolution) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`catalog/management/solutions/${encodeURIComponent(sol.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !sol.isActive }),
      });
      await load();
    } catch (err) {
      setError(messageOf(err, "Solution could not be updated."));
    } finally {
      setBusy(false);
    }
  }

  async function toggleFeature(feat: ManagedFeature) {
    setBusy(true);
    setError("");
    try {
      await adminRequest(`catalog/management/features/${encodeURIComponent(feat.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !feat.isActive }),
      });
      await load();
    } catch (err) {
      setError(messageOf(err, "Feature could not be updated."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="admin-view">
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="catalog-kind-tabs" role="tablist">
        <button type="button" className={section === "projects" ? "active" : ""} onClick={() => setSection("projects")}>
          Portfolio Projects ({projects.length})
        </button>
        <button type="button" className={section === "solutions" ? "active" : ""} onClick={() => setSection("solutions")}>
          Solution Templates ({solutions.length})
        </button>
        <button type="button" className={section === "features" ? "active" : ""} onClick={() => setSection("features")}>
          Modular Features ({features.length})
        </button>
      </div>

      {loading ? (
        <div className="admin-empty">Loading CMS records…</div>
      ) : section === "projects" ? (
        <>
          <form className="catalog-editor catalog-form" onSubmit={(e) => void createProject(e)}>
            <div className="admin-section-heading wide"><h2>Add portfolio project</h2></div>
            <label className="catalog-field">Title<input value={projTitle} onChange={(e) => { setProjTitle(e.target.value); if (!projSlug) setProjSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} required /></label>
            <label className="catalog-field">Slug<input value={projSlug} onChange={(e) => setProjSlug(e.target.value)} required /></label>
            <label className="catalog-field">Category<input value={projCategory} onChange={(e) => setProjCategory(e.target.value)} required /></label>
            <label className="catalog-field">
              Evidence level
              <select value={projEvidence} onChange={(e) => setProjEvidence(e.target.value)}>
                <option value="VERIFIED">VERIFIED</option>
                <option value="PROTOTYPE">PROTOTYPE</option>
                <option value="DEMO_CONCEPT">DEMO_CONCEPT</option>
                <option value="ARCHITECTURAL">ARCHITECTURAL</option>
              </select>
            </label>
            <label className="catalog-field">Status<input value={projStatus} onChange={(e) => setProjStatus(e.target.value)} required /></label>
            <label className="catalog-field">Stack (comma-separated)<input value={projStack} onChange={(e) => setProjStack(e.target.value)} required /></label>
            <label className="catalog-field wide">Summary<textarea rows={3} value={projSummary} onChange={(e) => setProjSummary(e.target.value)} required /></label>
            <button className="admin-primary-button" type="submit" disabled={busy}>Create project</button>
          </form>

          <div className="admin-record-list">
            {projects.map((project) => (
              <article className="admin-record" key={project.id}>
                <div className="admin-record-head">
                  <div>
                    <span className="admin-reference">{project.slug}</span>
                    <span className="admin-status">{project.published ? "PUBLISHED" : "HIDDEN"}</span>
                  </div>
                  <small>{project.evidenceLevel}</small>
                </div>
                <h2>{project.title}</h2>
                <p>{project.summary}</p>
                <div className="admin-record-actions">
                  <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void toggleProjectPublished(project)}>
                    {project.published ? "Unpublish" : "Publish"}
                  </button>
                  <button type="button" className="catalog-delete-button" disabled={busy} onClick={() => void deleteProject(project)}>
                    Delete
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      ) : section === "solutions" ? (
        <div className="admin-record-list">
          {solutions.map((sol) => (
            <article className="admin-record" key={sol.id}>
              <div className="admin-record-head">
                <div>
                  <span className="admin-reference">{sol.code}</span>
                  <span className="admin-status">{sol.isActive ? "ACTIVE" : "INACTIVE"}</span>
                </div>
                <small>{sol.slug}</small>
              </div>
              <h2>{sol.name}</h2>
              <p>{sol.tagline}</p>
              <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void toggleSolution(sol)}>
                {sol.isActive ? "Deactivate" : "Activate"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <>
          <form className="catalog-editor catalog-form" onSubmit={(e) => void createFeature(e)}>
            <div className="admin-section-heading wide"><h2>Add modular configurator feature</h2></div>
            <label className="catalog-field">
              Category
              <select value={featCategoryId} onChange={(e) => setFeatCategoryId(e.target.value)} required>
                {featureCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </label>
            <label className="catalog-field">Name<input value={featName} onChange={(e) => { setFeatName(e.target.value); if (!featSlug) setFeatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")); }} required /></label>
            <label className="catalog-field">Slug<input value={featSlug} onChange={(e) => setFeatSlug(e.target.value)} required /></label>
            <label className="catalog-field">NGN price<input type="number" min={0} value={featNgn} onChange={(e) => setFeatNgn(e.target.value)} required /></label>
            <label className="catalog-field">USD price<input type="number" min={0} value={featUsd} onChange={(e) => setFeatUsd(e.target.value)} required /></label>
            <label className="catalog-field wide">What it includes<textarea rows={2} value={featIncludes} onChange={(e) => setFeatIncludes(e.target.value)} required /></label>
            <button className="admin-primary-button" type="submit" disabled={busy}>Add feature</button>
          </form>

          <div className="admin-record-list">
            {features.map((feat) => (
              <article className="admin-record" key={feat.id}>
                <div className="admin-record-head">
                  <div>
                    <span className="admin-reference">{feat.category?.name}</span>
                    <span className="admin-status">{feat.isActive ? "ACTIVE" : "INACTIVE"}</span>
                  </div>
                  <small>NGN {feat.priceNgn} · USD {feat.priceUsd}</small>
                </div>
                <h2>{feat.name}</h2>
                <button type="button" className="admin-secondary-button" disabled={busy} onClick={() => void toggleFeature(feat)}>
                  {feat.isActive ? "Deactivate" : "Activate"}
                </button>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ============================================================================
// AUDIT LOGS PANEL
// ============================================================================

type AuditLogRow = {
  id: string;
  action: string;
  entity: string;
  entityId?: string | null;
  createdAt: string;
  user?: { email: string; username: string } | null;
};

export function AdminAuditLogsPanel() {
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async (query = "") => {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ page: "1", limit: "50" });
      if (query.trim()) qs.set("search", query.trim());
      const result = await adminRequest<{ data: AuditLogRow[] }>(
        `operations/audit-logs?${qs.toString()}`,
      );
      setLogs(result.data ?? []);
    } catch (err) {
      setError(messageOf(err, "Audit logs could not load."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load("");
  }, [load]);

  return (
    <div className="admin-view">
      {error && <p className="admin-alert" role="alert">{error}</p>}
      <form
        className="catalog-toolbar"
        onSubmit={(e) => {
          e.preventDefault();
          void load(search);
        }}
      >
        <input
          type="search"
          placeholder="Filter logs by action or entity…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minHeight: 36, padding: "6px 10px", border: "1px solid var(--line)", borderRadius: 5 }}
        />
        <button type="submit" className="admin-secondary-button" disabled={loading}>Filter</button>
      </form>

      {loading ? (
        <div className="admin-empty">Loading audit logs…</div>
      ) : logs.length === 0 ? (
        <div className="admin-empty">No audit log entries recorded yet.</div>
      ) : (
        <div className="intelligence-table-wrap">
          <table className="intelligence-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Actor</th>
              </tr>
            </thead>
            <tbody>
              {logs.map((row) => (
                <tr key={row.id}>
                  <td>{new Date(row.createdAt).toLocaleString()}</td>
                  <td><code>{row.action}</code></td>
                  <td>{row.entity}{row.entityId ? ` (${row.entityId.slice(0, 8)})` : ""}</td>
                  <td>{row.user ? `${row.user.username} (${row.user.email})` : "System"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
