"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { adminRequest } from "@/lib/admin-api";

type CatalogKind = "PRODUCT" | "SERVICE" | "PRICED_SERVICE" | "COURSE";
type PublishStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

type ManagedProduct = {
  id: string;
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  productType: string;
  categoryId?: string | null;
  priceNgn: number;
  priceUsd: number;
  salePriceNgn?: number | null;
  salePriceUsd?: number | null;
  status: PublishStatus;
  thumbnail?: string | null;
  previewImages?: unknown;
  deletedAt?: string | null;
  files: {
    id: string;
    filename: string;
    version: string;
    fileSize: number;
  }[];
};

type ServiceOffering = {
  id: string;
  slug: string;
  title: string;
  domain: string;
  shortSummary: string;
  description: string;
  deliverables: string[];
  skills: string[];
  targetIndustries?: string[] | null;
  evidenceLevel: string;
  isCommercialCore: boolean;
  isActive: boolean;
  sortOrder: number;
};

type PricedService = {
  id: string;
  slug: string;
  name: string;
  priceNgn: number;
  priceUsd: number;
  isStartingPrice: boolean;
  billingScope: string;
  pricingModel: string;
  sortOrder: number;
  isActive: boolean;
};

type Course = {
  id: string;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  track: string;
  level: string;
  ageGroup?: string | null;
  thumbnail?: string | null;
  priceNgn: number;
  priceUsd: number;
  isFree: boolean;
  status: PublishStatus;
  deletedAt?: string | null;
  instructorId: string;
  instructor: { id: string; username: string; email: string };
  modules: { id: string; title: string; lessons: { id: string; title: string }[] }[];
  _count: { modules: number; enrollments: number; quizzes: number; assignments: number };
};

type Instructor = { id: string; username: string; email: string };

type ManagerData = {
  products: ManagedProduct[];
  services: ServiceOffering[];
  pricedServices: PricedService[];
  courses: Course[];
  instructors: Instructor[];
};

type FormValues = Record<string, string | boolean>;
type CatalogRow = {
  id: string;
  title: string;
  slug: string;
  status: string;
  detail: string;
  archived: boolean;
  active: boolean;
  editValues: FormValues;
  outline?: string[];
  lessons?: { id: string; title: string }[];
};

const kindLabels: Record<CatalogKind, string> = {
  PRODUCT: "Products",
  SERVICE: "Service offerings",
  PRICED_SERVICE: "Priced services",
  COURSE: "Courses",
};

const endpoints: Record<CatalogKind, string> = {
  PRODUCT: "commerce/management/products",
  SERVICE: "content/management/services",
  PRICED_SERVICE: "catalog/management/professional-services",
  COURSE: "learning/management/courses",
};

const emptyValues: Record<CatalogKind, FormValues> = {
  PRODUCT: {
    title: "",
    slug: "",
    shortDescription: "",
    description: "",
    productType: "TEMPLATE",
    categoryId: "",
    priceNgn: "0",
    priceUsd: "0",
    salePriceNgn: "",
    salePriceUsd: "",
    status: "DRAFT",
    thumbnail: "",
    previewImages: "",
  },
  SERVICE: {
    title: "",
    slug: "",
    domain: "",
    shortSummary: "",
    description: "",
    deliverables: "",
    skills: "",
    targetIndustries: "",
    evidenceLevel: "STRONGLY_SUPPORTED",
    isCommercialCore: true,
    isActive: true,
    sortOrder: "0",
  },
  PRICED_SERVICE: {
    name: "",
    slug: "",
    priceNgn: "0",
    priceUsd: "0",
    isStartingPrice: false,
    billingScope: "",
    pricingModel: "ONE_TIME",
    sortOrder: "0",
    isActive: true,
  },
  COURSE: {
    title: "",
    slug: "",
    shortSummary: "",
    description: "",
    track: "",
    level: "BEGINNER",
    ageGroup: "",
    thumbnail: "",
    priceNgn: "0",
    priceUsd: "0",
    isFree: false,
    status: "DRAFT",
    instructorId: "",
  },
};

function asText(value: unknown): string {
  return value == null ? "" : String(value);
}

function toLines(value: unknown): string {
  return Array.isArray(value) ? value.map(asText).join("\n") : "";
}

function productValues(product: ManagedProduct): FormValues {
  return {
    title: product.title,
    slug: product.slug,
    shortDescription: product.shortDescription,
    description: product.description,
    productType: product.productType,
    categoryId: product.categoryId ?? "",
    priceNgn: String(product.priceNgn),
    priceUsd: String(product.priceUsd),
    salePriceNgn: asText(product.salePriceNgn),
    salePriceUsd: asText(product.salePriceUsd),
    status: product.status,
    thumbnail: product.thumbnail ?? "",
    previewImages: toLines(product.previewImages),
  };
}

function serviceValues(service: ServiceOffering): FormValues {
  return {
    title: service.title,
    slug: service.slug,
    domain: service.domain,
    shortSummary: service.shortSummary,
    description: service.description,
    deliverables: toLines(service.deliverables),
    skills: toLines(service.skills),
    targetIndustries: toLines(service.targetIndustries),
    evidenceLevel: service.evidenceLevel,
    isCommercialCore: service.isCommercialCore,
    isActive: service.isActive,
    sortOrder: String(service.sortOrder),
  };
}

function pricedServiceValues(service: PricedService): FormValues {
  return {
    name: service.name,
    slug: service.slug,
    priceNgn: String(service.priceNgn),
    priceUsd: String(service.priceUsd),
    isStartingPrice: service.isStartingPrice,
    billingScope: service.billingScope,
    pricingModel: service.pricingModel,
    sortOrder: String(service.sortOrder),
    isActive: service.isActive,
  };
}

function courseValues(course: Course): FormValues {
  return {
    title: course.title,
    slug: course.slug,
    shortSummary: course.shortSummary,
    description: course.description,
    track: course.track,
    level: course.level,
    ageGroup: course.ageGroup ?? "",
    thumbnail: course.thumbnail ?? "",
    priceNgn: String(course.priceNgn),
    priceUsd: String(course.priceUsd),
    isFree: course.isFree,
    status: course.status,
    instructorId: course.instructorId,
  };
}

function lines(value: string): string[] {
  return value.split(/\r?\n/).map((part) => part.trim()).filter(Boolean);
}

function amount(value: string, label: string, allowBlank = false): number | null {
  if (allowBlank && !value.trim()) return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${label} must be a whole number greater than or equal to zero.`);
  }
  return parsed;
}

function displayStatus(item: { status?: string; isActive?: boolean; deletedAt?: string | null }) {
  if (item.deletedAt) return "ARCHIVED";
  return item.status ?? (item.isActive ? "ACTIVE" : "INACTIVE");
}

export function AdminCatalogManager() {
  const [data, setData] = useState<ManagerData | null>(null);
  const [kind, setKind] = useState<CatalogKind>("PRODUCT");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [values, setValues] = useState<FormValues>(emptyValues.PRODUCT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const [products, services, pricedServices, coursesResult] = await Promise.all([
        adminRequest<ManagedProduct[]>(endpoints.PRODUCT),
        adminRequest<ServiceOffering[]>(endpoints.SERVICE),
        adminRequest<PricedService[]>(endpoints.PRICED_SERVICE),
        adminRequest<{ courses: Course[]; instructors: Instructor[] }>(endpoints.COURSE),
      ]);
      setData({
        products,
        services,
        pricedServices,
        courses: coursesResult.courses,
        instructors: coursesResult.instructors,
      });
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "The catalog could not be loaded.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function selectKind(nextKind: CatalogKind) {
    setKind(nextKind);
    setEditingId(null);
    setValues({ ...emptyValues[nextKind] });
    setError("");
    setNotice("");
  }

  function editItem(id: string, nextKind: CatalogKind, nextValues: FormValues) {
    setKind(nextKind);
    setEditingId(id);
    setValues(nextValues);
    setError("");
    setNotice("");
  }

  function setField(name: string, value: string | boolean) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      let payload: Record<string, unknown>;
      if (kind === "PRODUCT") {
        payload = {
          title: values.title,
          slug: values.slug,
          shortDescription: values.shortDescription,
          description: values.description,
          productType: values.productType,
          categoryId: values.categoryId || null,
          priceNgn: amount(String(values.priceNgn), "NGN price"),
          priceUsd: amount(String(values.priceUsd), "USD price"),
          salePriceNgn: amount(String(values.salePriceNgn), "NGN sale price", true),
          salePriceUsd: amount(String(values.salePriceUsd), "USD sale price", true),
          status: values.status,
          thumbnail: values.thumbnail || null,
          previewImages: lines(String(values.previewImages)),
        };
      } else if (kind === "SERVICE") {
        payload = {
          title: values.title,
          slug: values.slug,
          domain: values.domain,
          shortSummary: values.shortSummary,
          description: values.description,
          deliverables: lines(String(values.deliverables)),
          skills: lines(String(values.skills)),
          targetIndustries: lines(String(values.targetIndustries)),
          evidenceLevel: values.evidenceLevel,
          isCommercialCore: values.isCommercialCore,
          isActive: values.isActive,
          sortOrder: amount(String(values.sortOrder), "Display order"),
        };
      } else if (kind === "PRICED_SERVICE") {
        payload = {
          name: values.name,
          slug: values.slug,
          priceNgn: amount(String(values.priceNgn), "NGN price"),
          priceUsd: amount(String(values.priceUsd), "USD price"),
          isStartingPrice: values.isStartingPrice,
          billingScope: values.billingScope,
          pricingModel: values.pricingModel,
          sortOrder: amount(String(values.sortOrder), "Display order"),
          isActive: values.isActive,
        };
      } else {
        payload = {
          title: values.title,
          slug: values.slug,
          shortSummary: values.shortSummary,
          description: values.description,
          track: values.track,
          level: values.level,
          ageGroup: values.ageGroup || null,
          thumbnail: values.thumbnail || null,
          priceNgn: amount(String(values.priceNgn), "NGN price"),
          priceUsd: amount(String(values.priceUsd), "USD price"),
          isFree: values.isFree,
          status: values.status,
          ...(values.instructorId ? { instructorId: values.instructorId } : {}),
        };
      }

      const base = endpoints[kind];
      await adminRequest(
        editingId ? `${base}/${encodeURIComponent(editingId)}` : base,
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      setNotice(`${kindLabels[kind].replace(/s$/, "")} ${editingId ? "updated" : "created"}.`);
      setEditingId(null);
      setValues({ ...emptyValues[kind] });
      await load();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The catalog item could not be saved.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteItem(id: string) {
    if (!window.confirm("Archive or deactivate this item? It will no longer appear publicly.")) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(`${endpoints[kind]}/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      setNotice(`${kindLabels[kind].replace(/s$/, "")} archived.`);
      setEditingId(null);
      setValues({ ...emptyValues[kind] });
      await load();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "The catalog item could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  const rows: CatalogRow[] = !data
    ? []
    : kind === "PRODUCT"
      ? data.products.map((item) => ({
          id: item.id,
          title: item.title,
          slug: item.slug,
          status: displayStatus(item),
          detail: `${item.productType} · ${item.priceNgn} NGN / ${item.priceUsd} USD`,
          archived: Boolean(item.deletedAt),
          active: !item.deletedAt,
          editValues: productValues(item),
        }))
      : kind === "SERVICE"
        ? data.services.map((item) => ({
            id: item.id,
            title: item.title,
            slug: item.slug,
            status: displayStatus(item),
            detail: `${item.domain} · ${item.evidenceLevel}`,
            archived: !item.isActive,
            active: item.isActive,
            editValues: serviceValues(item),
          }))
        : kind === "PRICED_SERVICE"
          ? data.pricedServices.map((item) => ({
              id: item.id,
              title: item.name,
              slug: item.slug,
              status: displayStatus(item),
              detail: `${item.pricingModel} · ${item.priceNgn} NGN / ${item.priceUsd} USD`,
              archived: !item.isActive,
              active: item.isActive,
              editValues: pricedServiceValues(item),
            }))
          : data.courses.map((item) => ({
              id: item.id,
              title: item.title,
              slug: item.slug,
              status: displayStatus(item),
              detail: `${item.track} · ${item.level} · ${item._count.enrollments} enrollments · ${item._count.modules} modules`,
              archived: Boolean(item.deletedAt),
              active: !item.deletedAt,
              editValues: courseValues(item),
              outline: item.modules.flatMap((module) => [
                module.title,
                ...module.lessons.map((lesson) => `  - ${lesson.title}`),
              ]),
              lessons: item.modules.flatMap((module) => module.lessons),
            }));

  return (
    <div className="admin-view catalog-manager">
      <div className="catalog-toolbar">
        <div>
          <h2>Manage your catalog</h2>
          <p>Changes to published items update the public catalog.</p>
        </div>
        <button type="button" className="admin-secondary-button" onClick={() => void load()} disabled={busy}>
          {busy ? "Loading…" : "Refresh"}
        </button>
      </div>
      <div className="catalog-kind-tabs" role="tablist" aria-label="Catalog item type">
        {(Object.keys(kindLabels) as CatalogKind[]).map((value) => (
          <button
            type="button"
            role="tab"
            aria-selected={kind === value}
            className={kind === value ? "active" : ""}
            key={value}
            onClick={() => selectKind(value)}
          >
            {kindLabels[value]}
          </button>
        ))}
      </div>
      {error && <p className="admin-alert" role="alert">{error}</p>}
      {notice && <p className="admin-notice" role="status">{notice}</p>}

      <div className="catalog-manager-grid">
        <section className="catalog-items" aria-label={kindLabels[kind]}>
          <div className="admin-section-heading">
            <h2>{kindLabels[kind]}</h2>
            <span>{rows.length} records</span>
          </div>
          {rows.length === 0 ? (
            <div className="admin-empty">{data ? "No records yet." : "Loading catalog…"}</div>
          ) : (
            rows.map((item) => {
              return (
                <article className="catalog-item" key={item.id}>
                  <div className="catalog-item-heading">
                    <div>
                      <strong>{item.title}</strong>
                      <code>{item.slug}</code>
                    </div>
                    <span className="catalog-item-status">{item.status}</span>
                  </div>
                  <small>{item.detail}</small>
                  {kind === "COURSE" && item.outline && item.outline.length > 0 && (
                    <details className="catalog-course-outline">
                      <summary>Read course outline</summary>
                      <pre>{item.outline.join("\n")}</pre>
                      {item.lessons?.map((lesson) => (
                        <LessonVideoUpload key={lesson.id} lessonId={lesson.id} title={lesson.title} />
                      ))}
                    </details>
                  )}
                  <div className="catalog-item-actions">
                    <button
                      type="button"
                      className="admin-secondary-button"
                      onClick={() => editItem(item.id, kind, item.editValues)}
                    >
                      Edit parameters
                    </button>
                    <button
                      type="button"
                      className="catalog-delete-button"
                      onClick={() => void deleteItem(item.id)}
                      disabled={busy || item.archived}
                    >
                      Archive
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>

        <section className="catalog-editor">
          <div className="admin-section-heading">
            <h2>{editingId ? "Edit item" : `Add ${kindLabels[kind].replace(/s$/, "")}`}</h2>
            {editingId && (
              <button
                type="button"
                className="admin-secondary-button"
                onClick={() => {
                  setEditingId(null);
                  setValues({ ...emptyValues[kind] });
                }}
              >
                Cancel
              </button>
            )}
          </div>
          <form onSubmit={save} className="catalog-form">
            {kind === "PRODUCT" && (
              <>
                <ProductFields values={values} setField={setField} />
                {editingId && <PrivateProductFileUpload productId={editingId} />}
              </>
            )}
            {kind === "SERVICE" && <ServiceFields values={values} setField={setField} />}
            {kind === "PRICED_SERVICE" && <PricedServiceFields values={values} setField={setField} />}
            {kind === "COURSE" && (
              <CourseFields
                values={values}
                setField={setField}
                instructors={data?.instructors ?? []}
              />
            )}
            <button type="submit" className="admin-primary-button" disabled={busy}>
              {busy ? "Saving…" : editingId ? "Save changes" : "Create item"}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

function TextField({
  label,
  name,
  values,
  setField,
  type = "text",
  required = false,
  wide = false,
}: {
  label: string;
  name: string;
  values: FormValues;
  setField: (name: string, value: string | boolean) => void;
  type?: string;
  required?: boolean;
  wide?: boolean;
}) {
  return (
    <label className={`catalog-field${wide ? " wide" : ""}`}>
      {label}
      <input
        type={type}
        value={asText(values[name])}
        onChange={(event) => setField(name, event.target.value)}
        required={required}
      />
    </label>
  );
}

function TextAreaField({
  label,
  name,
  values,
  setField,
  rows = 3,
  hint,
}: {
  label: string;
  name: string;
  values: FormValues;
  setField: (name: string, value: string | boolean) => void;
  rows?: number;
  hint?: string;
}) {
  return (
    <label className="catalog-field wide">
      {label}
      <textarea
        rows={rows}
        value={asText(values[name])}
        onChange={(event) => setField(name, event.target.value)}
      />
      {hint && <small>{hint}</small>}
    </label>
  );
}

function SelectField({
  label,
  name,
  values,
  setField,
  options,
}: {
  label: string;
  name: string;
  values: FormValues;
  setField: (name: string, value: string | boolean) => void;
  options: string[];
}) {
  return (
    <label className="catalog-field">
      {label}
      <select
        value={asText(values[name])}
        onChange={(event) => setField(name, event.target.value)}
      >
        {options.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}
      </select>
    </label>
  );
}

function CheckboxField({
  label,
  name,
  values,
  setField,
}: {
  label: string;
  name: string;
  values: FormValues;
  setField: (name: string, value: string | boolean) => void;
}) {
  return (
    <label className="catalog-checkbox">
      <input
        type="checkbox"
        checked={Boolean(values[name])}
        onChange={(event) => setField(name, event.target.checked)}
      />
      {label}
    </label>
  );
}

function ProductFields({ values, setField }: { values: FormValues; setField: (name: string, value: string | boolean) => void }) {
  return (
    <>
      <TextField label="Title" name="title" values={values} setField={setField} required />
      <TextField label="Slug" name="slug" values={values} setField={setField} required />
      <SelectField label="Product type" name="productType" values={values} setField={setField} options={["BOOK", "SCRIPT", "TEMPLATE", "APP", "API", "DATASET", "COURSE", "AI_TOOL", "PLUGIN", "SERVICE_RETAINER"]} />
      <SelectField label="Publish status" name="status" values={values} setField={setField} options={["DRAFT", "PUBLISHED", "ARCHIVED"]} />
      <TextField label="Category ID (optional)" name="categoryId" values={values} setField={setField} />
      <TextField label="Thumbnail URL (optional)" name="thumbnail" values={values} setField={setField} />
      <TextField label="NGN price" name="priceNgn" values={values} setField={setField} type="number" />
      <TextField label="USD price" name="priceUsd" values={values} setField={setField} type="number" />
      <TextField label="NGN sale price (optional)" name="salePriceNgn" values={values} setField={setField} type="number" />
      <TextField label="USD sale price (optional)" name="salePriceUsd" values={values} setField={setField} type="number" />
      <TextAreaField label="Short description" name="shortDescription" values={values} setField={setField} rows={2} />
      <TextAreaField label="Description" name="description" values={values} setField={setField} rows={4} />
      <TextAreaField label="Preview image URLs" name="previewImages" values={values} setField={setField} rows={3} hint="One URL per line." />
    </>
  );
}

function PrivateProductFileUpload({ productId }: { productId: string }) {
  const [files, setFiles] = useState<{ id: string; filename: string; version: string; fileSize: number }[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const loadFiles = useCallback(async () => {
    try {
      const list = await adminRequest<{ id: string; filename: string; version: string; fileSize: number }[]>(
        `commerce/management/products/${encodeURIComponent(productId)}/files`,
      );
      setFiles(Array.isArray(list) ? list : []);
    } catch {
      setFiles([]);
    }
  }, [productId]);

  useEffect(() => {
    void loadFiles();
  }, [loadFiles]);

  async function upload() {
    if (!file) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const request = {
        filename: file.name,
        contentType: file.type || "application/octet-stream",
        fileSize: file.size,
      };
      const ticket = await adminRequest<{
        objectKey: string;
        uploadUrl: string;
        requiredHeaders: Record<string, string>;
      }>(`commerce/management/products/${encodeURIComponent(productId)}/files/upload-url`, {
        method: "POST",
        body: JSON.stringify(request),
      });
      const uploadResponse = await fetch(ticket.uploadUrl, {
        method: "PUT",
        headers: ticket.requiredHeaders,
        body: file,
      });
      if (!uploadResponse.ok) throw new Error("The private upload did not complete.");
      await adminRequest(`commerce/management/products/${encodeURIComponent(productId)}/files`, {
        method: "POST",
        body: JSON.stringify({ ...request, objectKey: ticket.objectKey, version: "1.0.0" }),
      });
      setFile(null);
      setMessage("Private file uploaded. Customers with a paid purchase can download it from their account.");
      await loadFiles();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The file could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteFile(fileId: string, filename: string) {
    if (!window.confirm(`Remove “${filename}”?`)) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await adminRequest(
        `commerce/management/products/${encodeURIComponent(productId)}/files/${encodeURIComponent(fileId)}`,
        { method: "DELETE" },
      );
      setMessage("Private file removed.");
      await loadFiles();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The file could not be removed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="catalog-private-upload">
      <h3>Private customer downloads</h3>
      <p>Upload a PDF, ZIP, text, CSV, or image file (up to 100 MB). Downloads require a paid purchase.</p>
      {files.length > 0 && (
        <ul style={{ margin: "6px 0", paddingLeft: 18, fontSize: 11 }}>
          {files.map((item) => (
            <li key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 4 }}>
              <span>{item.filename} · v{item.version} ({Math.max(1, Math.round(item.fileSize / 1024))} KB)</span>
              <button
                type="button"
                className="commerce-link-button"
                disabled={busy}
                onClick={() => void deleteFile(item.id, item.filename)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
      <input
        aria-label="Product file"
        type="file"
        accept=".pdf,.zip,.txt,.csv,.jpg,.jpeg,.png,.webp"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <button className="admin-secondary-button" type="button" onClick={() => void upload()} disabled={!file || busy}>
        {busy ? "Uploading…" : "Upload private file"}
      </button>
      {message && <p role="status">{message}</p>}
      {error && <p className="commerce-error" role="alert">{error}</p>}
    </section>
  );
}

function LessonVideoUpload({
  lessonId,
  title,
}: {
  lessonId: string;
  title: string;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function upload() {
    if (!file) return;
    setBusy(true);
    setMessage("");
    try {
      const ticket = await adminRequest<{ uploadUrl: string }>(
        `learning/lessons/${encodeURIComponent(lessonId)}/video/upload-url`,
        {
          method: "POST",
          body: JSON.stringify({ filename: file.name }),
        },
      );
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(ticket.uploadUrl, {
        method: "POST",
        body: formData,
      });
      if (!response.ok) throw new Error("The video upload did not complete.");
      setFile(null);
      setMessage("Video uploaded privately.");
    } catch (requestError) {
      setMessage(
        requestError instanceof Error
          ? requestError.message
          : "The video could not be uploaded.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="catalog-video-upload">
      <label>
        Upload video for {title}
        <input
          type="file"
          accept="video/*"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <button
        type="button"
        className="admin-secondary-button"
        onClick={() => void upload()}
        disabled={!file || busy}
      >
        {busy ? "Uploading…" : "Upload private video"}
      </button>
      {message && <small role="status">{message}</small>}
    </div>
  );
}

function ServiceFields({ values, setField }: { values: FormValues; setField: (name: string, value: string | boolean) => void }) {
  return (
    <>
      <TextField label="Title" name="title" values={values} setField={setField} required />
      <TextField label="Slug" name="slug" values={values} setField={setField} required />
      <TextField label="Domain" name="domain" values={values} setField={setField} required />
      <SelectField label="Evidence level" name="evidenceLevel" values={values} setField={setField} options={["VERIFIED", "STRONGLY_SUPPORTED", "DEVELOPING", "EXPERIMENTAL", "NOT_ESTABLISHED"]} />
      <TextAreaField label="Short summary" name="shortSummary" values={values} setField={setField} rows={2} />
      <TextAreaField label="Description" name="description" values={values} setField={setField} rows={4} />
      <TextAreaField label="Deliverables" name="deliverables" values={values} setField={setField} hint="One item per line." />
      <TextAreaField label="Skills" name="skills" values={values} setField={setField} hint="One item per line." />
      <TextAreaField label="Target industries" name="targetIndustries" values={values} setField={setField} hint="One industry per line." />
      <TextField label="Display order" name="sortOrder" values={values} setField={setField} type="number" />
      <CheckboxField label="Commercial core service" name="isCommercialCore" values={values} setField={setField} />
      <CheckboxField label="Active on public site" name="isActive" values={values} setField={setField} />
    </>
  );
}

function PricedServiceFields({ values, setField }: { values: FormValues; setField: (name: string, value: string | boolean) => void }) {
  return (
    <>
      <TextField label="Name" name="name" values={values} setField={setField} required />
      <TextField label="Slug" name="slug" values={values} setField={setField} required />
      <TextField label="Billing scope" name="billingScope" values={values} setField={setField} required />
      <SelectField label="Pricing model" name="pricingModel" values={values} setField={setField} options={["ONE_TIME", "PER_INTEGRATION", "SETUP_PLUS_USAGE", "MONTHLY", "CUSTOM"]} />
      <TextField label="NGN price" name="priceNgn" values={values} setField={setField} type="number" />
      <TextField label="USD price" name="priceUsd" values={values} setField={setField} type="number" />
      <TextField label="Display order" name="sortOrder" values={values} setField={setField} type="number" />
      <CheckboxField label="Display as starting price" name="isStartingPrice" values={values} setField={setField} />
      <CheckboxField label="Active in quote configurator" name="isActive" values={values} setField={setField} />
    </>
  );
}

function CourseFields({
  values,
  setField,
  instructors,
}: {
  values: FormValues;
  setField: (name: string, value: string | boolean) => void;
  instructors: Instructor[];
}) {
  return (
    <>
      <TextField label="Title" name="title" values={values} setField={setField} required />
      <TextField label="Slug" name="slug" values={values} setField={setField} required />
      <TextField label="Track" name="track" values={values} setField={setField} required />
      <SelectField label="Level" name="level" values={values} setField={setField} options={["BEGINNER", "INTERMEDIATE", "ADVANCED"]} />
      <SelectField label="Publish status" name="status" values={values} setField={setField} options={["DRAFT", "PUBLISHED", "ARCHIVED"]} />
      <label className="catalog-field">
        Instructor
        <select value={asText(values.instructorId)} onChange={(event) => setField("instructorId", event.target.value)}>
          <option value="">Use my account</option>
          {instructors.map((instructor) => (
            <option key={instructor.id} value={instructor.id}>{instructor.username} · {instructor.email}</option>
          ))}
        </select>
      </label>
      <TextField label="Age group (optional)" name="ageGroup" values={values} setField={setField} />
      <TextField label="Thumbnail URL (optional)" name="thumbnail" values={values} setField={setField} />
      <TextField label="NGN price" name="priceNgn" values={values} setField={setField} type="number" />
      <TextField label="USD price" name="priceUsd" values={values} setField={setField} type="number" />
      <TextAreaField label="Short summary" name="shortSummary" values={values} setField={setField} rows={2} />
      <TextAreaField label="Description" name="description" values={values} setField={setField} rows={4} />
      <CheckboxField label="Free course" name="isFree" values={values} setField={setField} />
    </>
  );
}
