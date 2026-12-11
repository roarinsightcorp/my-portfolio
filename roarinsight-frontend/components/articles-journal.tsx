"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { apiRequest } from "@/lib/api";

type Category = {
  id: string;
  name: string;
  slug: string;
};

type ArticleSummary = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage?: string | null;
  readingTime?: number | null;
  views: number;
  publishedAt?: string | null;
  createdAt: string;
  category?: { id: string; name: string; slug: string } | null;
  author?: { id: string; username: string } | null;
};

type ArticlePageResult = {
  data: ArticleSummary[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export function ArticlesJournalPage() {
  const [articles, setArticles] = useState<ArticleSummary[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Category[]>("/content/categories")
      .then((result) => {
        if (active && Array.isArray(result)) setCategories(result);
      })
      .catch(() => {
        // Categories filter is optional.
      });
    return () => {
      active = false;
    };
  }, []);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "9",
      });
      if (selectedCategory) params.set("category", selectedCategory);
      if (search.trim()) params.set("search", search.trim());
      const result = await apiRequest<ArticlePageResult>(
        `/content/articles?${params.toString()}`,
      );
      setArticles(result.data);
      setTotalPages(Math.max(1, result.meta.totalPages || 1));
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Journal articles could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedCategory]);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>JOURNAL &amp; FIELD NOTES</span>
        </Link>
        <nav aria-label="Journal navigation">
          <Link href="/">Home</Link>
          <Link href="/services">Services</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/shop">Shop</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </header>

      <div className="commerce-shell">
        <p className="commerce-eyebrow">ROARINSIGHT JOURNAL</p>
        <h1 className="commerce-title">
          Engineering notes, practical AI, and digital systems.
        </h1>

        <div className="commerce-toolbar">
          <label className="commerce-search">
            <span className="sr-only">Search articles</span>
            <input
              type="search"
              placeholder="Search articles by topic or keyword…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
            />
          </label>
          {categories.length > 0 && (
            <div className="filter-chips" role="group" aria-label="Filter by category">
              <button
                type="button"
                className={`filter-chip ${selectedCategory === "" ? "selected" : ""}`}
                onClick={() => {
                  setSelectedCategory("");
                  setPage(1);
                }}
              >
                All topics
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`filter-chip ${selectedCategory === category.slug ? "selected" : ""}`}
                  onClick={() => {
                    setSelectedCategory(category.slug);
                    setPage(1);
                  }}
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {error && <p className="commerce-error" role="alert">{error}</p>}

        {loading ? (
          <div className="commerce-empty" role="status">
            Loading journal articles…
          </div>
        ) : articles.length === 0 ? (
          <div className="commerce-empty">
            <p>No published articles match your filter yet.</p>
            <Link className="commerce-button" href="/contact">
              Start a conversation
            </Link>
          </div>
        ) : (
          <>
            <div className="commerce-product-grid">
              {articles.map((article) => (
                <article className="commerce-product-card journal-card" key={article.id}>
                  <Link href={`/articles/${encodeURIComponent(article.slug)}`} className="commerce-product-art">
                    {article.coverImage ? (
                      <img src={article.coverImage} alt={article.title} className="journal-cover-img" />
                    ) : (
                      <span>
                        {article.title.slice(0, 2).toUpperCase()}
                        <span>{article.category?.name || "JOURNAL"}</span>
                      </span>
                    )}
                  </Link>
                  <div className="commerce-product-copy">
                    <span className="commerce-product-category">
                      {article.category?.name || "Engineering"}
                      {article.readingTime ? ` · ${article.readingTime} min read` : ""}
                    </span>
                    <h2>
                      <Link href={`/articles/${encodeURIComponent(article.slug)}`}>
                        {article.title}
                      </Link>
                    </h2>
                    <p>{article.excerpt}</p>
                    <div className="commerce-course-foot">
                      <small>
                        {article.author?.username ? `By ${article.author.username}` : "RoarInsightCorp"}
                        {" · "}
                        {new Date(article.publishedAt || article.createdAt).toLocaleDateString()}
                      </small>
                      <Link
                        href={`/articles/${encodeURIComponent(article.slug)}`}
                        className="commerce-text-link"
                      >
                        Read →
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="journal-pagination">
                <button
                  type="button"
                  className="admin-secondary-button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                  ← Previous
                </button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  className="admin-secondary-button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
