"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { CustomerApiError, customerRequest } from "@/lib/customer-api";

type Lesson = {
  id: string;
  title: string;
  contentType: string;
  content?: string | null;
  hasVideo: boolean;
  durationMinutes: number;
};

type CourseModule = {
  id: string;
  title: string;
  description?: string | null;
  lessons: Lesson[];
};

type CourseEnrollment = {
  id: string;
  status: string;
  progressPercent: number;
  course: {
    slug: string;
    title: string;
    shortSummary: string;
    description: string;
    track: string;
    level: string;
    instructor?: { username: string } | null;
    modules: CourseModule[];
  };
  lessonProgress: { lessonId: string; completedAt: string }[];
  certificate?: { certificateCode: string; issuedAt: string } | null;
};

type CompletionResult = {
  enrollment: Pick<CourseEnrollment, "status" | "progressPercent"> & {
    completedAt?: string | null;
  };
  certificate?: CourseEnrollment["certificate"];
};

export function CourseLearningPage() {
  const { slug } = useParams<{ slug: string }>();
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoLoading, setVideoLoading] = useState(false);

  const loadCourse = useCallback(async () => {
    setLoading(true);
    setError("");
    setNeedsSignIn(false);
    try {
      const result = await customerRequest<CourseEnrollment>(
        `learning/enrollments/${encodeURIComponent(slug)}`,
      );
      setEnrollment(result);
      setSelectedLessonId((selected) => {
        const allLessons = result.course.modules.flatMap((module) => module.lessons);
        if (allLessons.some((lesson) => lesson.id === selected)) return selected;
        const completedIds = new Set(result.lessonProgress.map((item) => item.lessonId));
        return allLessons.find((lesson) => !completedIds.has(lesson.id))?.id ?? allLessons[0]?.id ?? "";
      });
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setError(requestError instanceof Error ? requestError.message : "Course content could not load.");
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadCourse();
  }, [loadCourse]);

  const lessons = useMemo(
    () => enrollment?.course.modules.flatMap((module) => module.lessons) ?? [],
    [enrollment],
  );
  const completedLessons = useMemo(
    () => new Set(enrollment?.lessonProgress.map((item) => item.lessonId) ?? []),
    [enrollment],
  );
  const selectedLesson = lessons.find((lesson) => lesson.id === selectedLessonId) ?? lessons[0];

  useEffect(() => {
    let active = true;
    setVideoUrl("");
    if (!selectedLesson?.hasVideo) return () => { active = false; };
    setVideoLoading(true);
    customerRequest<{ playbackUrl: string }>(
      `learning/lessons/${encodeURIComponent(selectedLesson.id)}/video-token`,
    )
      .then((result) => {
        if (active) setVideoUrl(result.playbackUrl);
      })
      .catch((requestError: unknown) => {
        if (active) setError(requestError instanceof Error ? requestError.message : "Video playback is unavailable.");
      })
      .finally(() => {
        if (active) setVideoLoading(false);
      });
    return () => { active = false; };
  }, [selectedLesson?.id, selectedLesson?.hasVideo]);

  async function completeLesson() {
    if (!selectedLesson) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await customerRequest<CompletionResult>(
        `learning/lessons/${encodeURIComponent(selectedLesson.id)}/complete`,
        { method: "POST" },
      );
      setEnrollment((current) =>
        current
          ? {
              ...current,
              ...result.enrollment,
              lessonProgress: current.lessonProgress.some((item) => item.lessonId === selectedLesson.id)
                ? current.lessonProgress
                : [...current.lessonProgress, { lessonId: selectedLesson.id, completedAt: new Date().toISOString() }],
              certificate: result.certificate ?? current.certificate,
            }
          : current,
      );
      const currentIndex = lessons.findIndex((lesson) => lesson.id === selectedLesson.id);
      const nextLesson = lessons.slice(currentIndex + 1).find((lesson) => !completedLessons.has(lesson.id));
      if (nextLesson) setSelectedLessonId(nextLesson.id);
      setNotice(result.certificate ? "Course complete. Your certificate has been issued." : "Lesson marked complete. Keep going.");
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      setError(requestError instanceof Error ? requestError.message : "This lesson could not be marked complete.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">RoarInsight<span>FUTURE TECH ACADEMY</span></Link>
        <nav aria-label="Learning navigation">
          <Link href="/">Home</Link>
          <Link href="/account">My account</Link>
          <Link href="/academy">Academy</Link>
        </nav>
      </header>
      <div className="learning-shell">
        {loading ? (
          <div className="commerce-empty" role="status">Opening your course…</div>
        ) : needsSignIn ? (
          <div className="commerce-empty">
            <p>Sign in to continue learning.</p>
            <Link className="commerce-button" href="/login">Sign in</Link>
          </div>
        ) : error && !enrollment ? (
          <div className="commerce-empty">
            <p className="commerce-error" role="alert">{error}</p>
            <Link className="commerce-text-link" href="/account">Back to your account</Link>
          </div>
        ) : enrollment ? (
          <>
            <Link className="learning-back-link" href="/account">← Back to your dashboard</Link>
            <section className="learning-heading">
              <div>
                <p className="commerce-eyebrow">{enrollment.course.track} · {enrollment.course.level}</p>
                <h1>{enrollment.course.title}</h1>
                <p>{enrollment.course.shortSummary}</p>
                {enrollment.course.instructor?.username && <span>Instructor · {enrollment.course.instructor.username}</span>}
              </div>
              <div className="learning-progress-card">
                <span>Your progress</span>
                <strong>{enrollment.progressPercent}%</strong>
                <div className="portal-progress-track" role="progressbar" aria-valuenow={enrollment.progressPercent} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
                  <span style={{ width: `${Math.min(100, Math.max(0, enrollment.progressPercent))}%` }} />
                </div>
              </div>
            </section>
            {error && <p className="commerce-error" role="alert">{error}</p>}
            {notice && <p className="commerce-message" role="status">{notice}</p>}
            <div className="learning-layout">
              <aside className="learning-sidebar" aria-label="Course lessons">
                <h2>Course content</h2>
                {enrollment.course.modules.map((module, index) => (
                  <section className="learning-module" key={module.id}>
                    <h3><span>{String(index + 1).padStart(2, "0")}</span>{module.title}</h3>
                    {module.description && <p>{module.description}</p>}
                    <ol>
                      {module.lessons.map((lesson) => {
                        const completed = completedLessons.has(lesson.id);
                        return (
                          <li key={lesson.id}>
                            <button
                              className={selectedLesson?.id === lesson.id ? "selected" : ""}
                              type="button"
                              aria-current={selectedLesson?.id === lesson.id ? "step" : undefined}
                              onClick={() => setSelectedLessonId(lesson.id)}
                            >
                              <span className="learning-lesson-state" aria-hidden="true">{completed ? "✓" : "○"}</span>
                              <span>{lesson.title}<small>{lesson.durationMinutes} min · {lesson.contentType.toLowerCase()}</small></span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </section>
                ))}
              </aside>
              <section className="learning-lesson-panel" aria-live="polite">
                {selectedLesson ? (
                  <>
                    <p className="commerce-eyebrow">{selectedLesson.contentType} · {selectedLesson.durationMinutes} MIN</p>
                    <h2>{selectedLesson.title}</h2>
                    {selectedLesson.hasVideo && (
                      videoUrl ? (
                        <iframe
                          className="learning-video-player"
                          src={videoUrl}
                          title={`${selectedLesson.title} video`}
                          allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                          allowFullScreen
                          referrerPolicy="strict-origin"
                        />
                      ) : (
                        <p className="learning-content-empty" role="status">
                          {videoLoading ? "Preparing secure video…" : "Secure video is unavailable."}
                        </p>
                      )
                    )}
                    {selectedLesson.content ? (
                      <div className="learning-lesson-content">{selectedLesson.content}</div>
                    ) : !selectedLesson.hasVideo ? (
                      <p className="learning-content-empty">The instructor has not added lesson content yet.</p>
                    ) : null}
                    <div className="learning-lesson-footer">
                      {completedLessons.has(selectedLesson.id) ? (
                        <span className="learning-completed-label">✓ Lesson completed</span>
                      ) : (
                        <button className="commerce-button" type="button" onClick={() => void completeLesson()} disabled={busy}>
                          {busy ? "Saving progress…" : "Mark lesson complete"}
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="learning-content-empty">
                    <h2>Course content is being prepared.</h2>
                    <p>There are no lessons published in this course yet.</p>
                  </div>
                )}
                {enrollment.certificate && (
                  <div className="learning-certificate">
                    <span>COURSE CERTIFICATE</span>
                    <strong>{enrollment.certificate.certificateCode}</strong>
                    <small>Issued {new Date(enrollment.certificate.issuedAt).toLocaleDateString()}</small>
                  </div>
                )}
              </section>
            </div>
            <p className="learning-course-description">{enrollment.course.description}</p>
          </>
        ) : null}
      </div>
    </main>
  );
}
