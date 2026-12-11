"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api";
import { CustomerApiError, customerRequest } from "@/lib/customer-api";

type CommentRecord = {
  id: string;
  body: string;
  createdAt: string;
  user: { id: string; username: string };
};

type ArticleRecord = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  coverImage?: string | null;
  readingTime?: number | null;
  views: number;
  publishedAt?: string | null;
  createdAt: string;
  category?: { id: string; name: string; slug: string } | null;
  author?: { id: string; username: string } | null;
  comments: CommentRecord[];
};

export function ArticleDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<ArticleRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [commentBody, setCommentBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commentNotice, setCommentNotice] = useState("");
  const [commentError, setCommentError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);

  const loadArticle = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<ArticleRecord>(
        `/content/articles/${encodeURIComponent(slug)}`,
      );
      setArticle(result);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "This article could not be loaded.",
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadArticle();
  }, [loadArticle]);

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!article || !commentBody.trim()) return;
    setSubmitting(true);
    setCommentError("");
    setCommentNotice("");
    setNeedsSignIn(false);
    try {
      await customerRequest(`content/articles/${encodeURIComponent(article.id)}/comments`, {
        method: "POST",
        body: JSON.stringify({ body: commentBody.trim() }),
      });
      setCommentBody("");
      setCommentNotice("Your comment has been posted.");
      await loadArticle();
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setCommentError(
        requestError instanceof Error
          ? requestError.message
          : "Your comment could not be posted.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">
          RoarInsight<span>JOURNAL &amp; FIELD NOTES</span>
        </Link>
        <nav aria-label="Article navigation">
          <Link href="/">Home</Link>
          <Link href="/articles">All articles</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/contact">Contact</Link>
        </nav>
      </header>

      <div className="commerce-shell journal-detail-shell">
        <Link className="learning-back-link" href="/articles">
          ← Back to Journal
        </Link>

        {loading ? (
          <div className="commerce-empty" role="status">
            Loading article…
          </div>
        ) : error || !article ? (
          <div className="commerce-empty">
            <p className="commerce-error" role="alert">
              {error || "Article not found."}
            </p>
            <Link className="commerce-button" href="/articles">
              Browse Journal
            </Link>
          </div>
        ) : (
          <>
            <article className="journal-article">
              <p className="commerce-eyebrow">
                {article.category?.name || "JOURNAL"}
                {article.readingTime ? ` · ${article.readingTime} MIN READ` : ""}
              </p>
              <h1 className="commerce-title">{article.title}</h1>
              <p className="journal-excerpt">{article.excerpt}</p>
              <div className="journal-meta">
                <span>
                  By {article.author?.username || "RoarInsightCorp"}
                </span>
                <span>
                  {new Date(article.publishedAt || article.createdAt).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </span>
                <span>{article.views} views</span>
              </div>

              {article.coverImage && (
                <div className="journal-hero-media">
                  <img src={article.coverImage} alt={article.title} />
                </div>
              )}

              <div className="journal-body">{article.content}</div>
            </article>

            <section className="journal-comments" aria-label="Article discussion">
              <h2>Discussion ({article.comments.length})</h2>
              <form className="journal-comment-form" onSubmit={(event) => void submitComment(event)}>
                <label>
                  Add a comment
                  <textarea
                    rows={3}
                    value={commentBody}
                    onChange={(event) => setCommentBody(event.target.value)}
                    placeholder="Share a question, insight, or implementation note…"
                    required
                  />
                </label>
                {commentNotice && <p className="commerce-message" role="status">{commentNotice}</p>}
                {commentError && (
                  <p className="commerce-error" role="alert">
                    {commentError}{" "}
                    {needsSignIn && <Link href="/login">Sign in to comment →</Link>}
                  </p>
                )}
                <button className="commerce-button" type="submit" disabled={submitting}>
                  {submitting ? "Posting…" : "Post comment"}
                </button>
              </form>

              {article.comments.length === 0 ? (
                <p className="journal-no-comments">
                  No comments yet. Start the discussion above.
                </p>
              ) : (
                <div className="journal-comment-list">
                  {article.comments.map((comment) => (
                    <article className="journal-comment-card" key={comment.id}>
                      <div className="journal-comment-head">
                        <strong>{comment.user.username}</strong>
                        <time>{new Date(comment.createdAt).toLocaleDateString()}</time>
                      </div>
                      <p>{comment.body}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  );
}
