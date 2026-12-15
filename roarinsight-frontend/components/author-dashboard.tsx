"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import { customerRequest } from "@/lib/customer-api";
import { usePrivilegedSessionGuard, useRequiredRoleSession } from "@/lib/privileged-session-guard";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type Article = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage?: string | null;
  categoryId?: string | null;
  readingTime?: number | null;
  status: string;
  views: number;
  updatedAt: string;
  category?: { id?: string; name: string } | null;
  _count: { comments: number };
};

type ArticleDraft = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage: string;
  categoryId: string;
  readingTime: string;
  status: "DRAFT" | "PUBLISHED";
};

const emptyDraft: ArticleDraft = {
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  coverImage: "",
  categoryId: "",
  readingTime: "5",
  status: "DRAFT",
};

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function slugFromTitle(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function AuthorDashboardPage() {
  const access = useRequiredRoleSession(["AUTHOR"]);
  usePrivilegedSessionGuard(access.roles, { endpoint: "/api/auth/logout" });
  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [draft, setDraft] = useState<ArticleDraft>(emptyDraft);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [result, categoryList] = await Promise.all([
        customerRequest<Article[]>("content/author/articles"),
        apiRequest<Category[]>("/content/categories").catch(() => [] as Category[]),
      ]);
      setArticles(result);
      if (Array.isArray(categoryList)) setCategories(categoryList);
    } catch (requestError) {
      setError(messageOf(requestError, "Your articles could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (access.status === "allowed") void loadArticles();
  }, [access.status, loadArticles]);

  function editArticle(article: Article) {
    setEditingId(article.id);
    setDraft({
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      content: article.content,
      coverImage: article.coverImage ?? "",
      categoryId: article.categoryId ?? article.category?.id ?? "",
      readingTime: String(article.readingTime ?? 5),
      status: article.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
    });
    setPreviewMode(false);
    setError("");
    setNotice("");
  }

  function resetEditor() {
    setEditingId(null);
    setDraft(emptyDraft);
    setPreviewMode(false);
  }

  async function saveArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const readingTime = Number(draft.readingTime);
      const payload = {
        slug: draft.slug.trim() || slugFromTitle(draft.title),
        title: draft.title.trim(),
        excerpt: draft.excerpt.trim(),
        content: draft.content.trim(),
        coverImage: draft.coverImage.trim() || undefined,
        categoryId: draft.categoryId || undefined,
        readingTime: Number.isInteger(readingTime) && readingTime > 0 ? readingTime : undefined,
        status: draft.status,
      };
      await customerRequest(
        editingId ? `content/author/articles/${encodeURIComponent(editingId)}` : "content/articles",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify(payload),
        },
      );
      setNotice(editingId ? "Article updated." : "Article saved.");
      resetEditor();
      await loadArticles();
    } catch (requestError) {
      setError(messageOf(requestError, "The article could not be saved."));
    } finally {
      setBusy(false);
    }
  }

  async function archiveArticle(article: Article) {
    if (!window.confirm(`Archive “${article.title}”?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await customerRequest(`content/author/articles/${encodeURIComponent(article.id)}`, { method: "DELETE" });
      setNotice("Article archived.");
      if (editingId === article.id) resetEditor();
      await loadArticles();
    } catch (requestError) {
      setError(messageOf(requestError, "The article could not be archived."));
    } finally {
      setBusy(false);
    }
  }

  const publishedCount = articles.filter((article) => article.status === "PUBLISHED").length;
  const totalViews = articles.reduce((total, article) => total + article.views, 0);

  if (access.status !== "allowed") return <main className="portal-page"><p role="status">Checking author access…</p></main>;

  return (
    <main className="portal-page">
      <header className="portal-header">
        <Link className="portal-brand" href="/"><span className="portal-brand-mark" aria-hidden="true">R</span><span>RoarInsightCorp<small>AUTHOR STUDIO</small></span></Link>
        <nav className="portal-nav" aria-label="Author navigation">
          <Link href="/account">Account</Link>
          <Link href="/articles">Journal</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/instructor">Instructor studio</Link>
        </nav>
      </header>
      <div className="portal-shell">
        <section className="portal-hero">
          <div>
            <p className="portal-eyebrow">ROARINSIGHT JOURNAL · AUTHOR VIEW</p>
            <h1>Turn your ideas into useful stories.</h1>
            <p>Write, preview, and publish articles while tracking how your work reaches readers.</p>
          </div>
        </section>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        <section className="portal-stat-grid" aria-label="Author summary">
          <SummaryCard label="Your articles" value={articles.length} />
          <SummaryCard label="Published" value={publishedCount} />
          <SummaryCard label="Article views" value={totalViews} />
        </section>
        <section className="portal-section">
          <div className="portal-section-heading">
            <div><p className="portal-eyebrow">WRITING DESK</p><h2>{editingId ? "Edit article" : "Write an article"}</h2></div>
            <div style={{ display: "flex", gap: 12 }}>
              <button
                className="admin-secondary-button"
                type="button"
                onClick={() => setPreviewMode((current) => !current)}
              >
                {previewMode ? "Back to editor" : "Preview"}
              </button>
              {editingId && <button className="commerce-link-button" type="button" onClick={resetEditor}>Cancel edit</button>}
            </div>
          </div>

          {previewMode ? (
            <article className="journal-article">
              <p className="commerce-eyebrow">PREVIEW · {draft.readingTime || "5"} MIN READ</p>
              <h2 className="commerce-title" style={{ fontSize: 28 }}>{draft.title || "Untitled article"}</h2>
              <p className="journal-excerpt">{draft.excerpt || "Your short excerpt will appear here."}</p>
              <div className="journal-body">{draft.content || "Start writing content in the editor."}</div>
            </article>
          ) : (
            <form className="portal-identity-card studio-form" onSubmit={(event) => void saveArticle(event)}>
              <label className="studio-field">Article title<input value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value, slug: draft.slug || slugFromTitle(event.target.value) })} required /></label>
              <label className="studio-field">URL slug<input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: slugFromTitle(event.target.value) })} required /></label>
              <label className="studio-field">
                Category
                <select value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })}>
                  <option value="">Uncategorized</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.name}</option>
                  ))}
                </select>
              </label>
              <label className="studio-field">
                Reading time (minutes)
                <input type="number" min={1} value={draft.readingTime} onChange={(event) => setDraft({ ...draft, readingTime: event.target.value })} />
              </label>
              <label className="studio-field">Cover image URL<input type="url" value={draft.coverImage} onChange={(event) => setDraft({ ...draft, coverImage: event.target.value })} /></label>
              <label className="studio-field">Publishing status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as ArticleDraft["status"] })}><option value="DRAFT">Save as draft</option><option value="PUBLISHED">Publish now</option></select></label>
              <label className="studio-field wide">Short excerpt<textarea rows={2} value={draft.excerpt} onChange={(event) => setDraft({ ...draft, excerpt: event.target.value })} required /></label>
              <label className="studio-field wide">Article content<textarea rows={10} value={draft.content} onChange={(event) => setDraft({ ...draft, content: event.target.value })} required /></label>
              <button className="admin-primary-button" type="submit" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Create article"}</button>
            </form>
          )}
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">YOUR WORK</p><h2>Articles</h2></div><button className="commerce-link-button" type="button" onClick={() => void loadArticles()} disabled={loading}>Refresh</button></div>
          {loading ? <div className="portal-empty">Loading your articles…</div> : articles.length ? (
            <div className="studio-article-list">
              {articles.map((article) => (
                <article className="studio-article-row" key={article.id}>
                  <div>
                    <h3>{article.title}</h3>
                    <p>{article.status.replaceAll("_", " ")} · {article.views} views · {article._count.comments} comments · Updated {new Date(article.updatedAt).toLocaleDateString()}</p>
                  </div>
                  <div className="studio-actions">
                    {article.status === "PUBLISHED" && (
                      <Link className="portal-inline-link" href={`/articles/${encodeURIComponent(article.slug)}`}>
                        View live ↗
                      </Link>
                    )}
                    <button className="admin-secondary-button" type="button" onClick={() => editArticle(article)}>Edit</button>
                    <button className="commerce-link-button" type="button" onClick={() => void archiveArticle(article)} disabled={busy}>Archive</button>
                  </div>
                </article>
              ))}
            </div>
          ) : <div className="portal-empty">You have not written an article yet.</div>}
        </section>
      </div>
    </main>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return <article className="portal-stat-card"><span>{label}</span><strong>{value}</strong></article>;
}
