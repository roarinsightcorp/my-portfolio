"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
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

type QuizQuestion = {
  id: string;
  prompt: string;
  options: string[] | Record<string, string>;
  sortOrder: number;
};

type QuizAttempt = {
  id: string;
  score: number;
  passed: boolean;
  submittedAt: string;
};

type CourseQuiz = {
  id: string;
  title: string;
  description?: string | null;
  passingScore: number;
  questions: QuizQuestion[];
  attempts?: QuizAttempt[];
};

type AssignmentSubmission = {
  id: string;
  status: string;
  content?: string | null;
  submissionUrl?: string | null;
  score?: number | null;
  feedback?: string | null;
  submittedAt: string;
  gradedAt?: string | null;
};

type CourseAssignment = {
  id: string;
  title: string;
  instructions: string;
  maxScore: number;
  dueDate?: string | null;
  submissions?: AssignmentSubmission[];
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
    quizzes?: CourseQuiz[];
    assignments?: CourseAssignment[];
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

type QuizAttemptResult = QuizAttempt & {
  breakdown?: {
    questionId: string;
    isCorrect: boolean;
    correctAnswer: string;
    explanation?: string | null;
  }[];
};

function normalizeOptions(options: QuizQuestion["options"]): string[] {
  if (Array.isArray(options)) return options.map(String);
  if (options && typeof options === "object") {
    return Object.values(options).map(String);
  }
  return [];
}

export function CourseLearningPage() {
  const { slug } = useParams<{ slug: string }>();
  const [enrollment, setEnrollment] = useState<CourseEnrollment | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [activeView, setActiveView] = useState<"lessons" | "quizzes" | "assignments">("lessons");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoRetryCount, setVideoRetryCount] = useState(0);

  const [quizAnswers, setQuizAnswers] = useState<Record<string, Record<string, string>>>({});
  const [quizResults, setQuizResults] = useState<Record<string, QuizAttemptResult>>({});

  const [assignmentDrafts, setAssignmentDrafts] = useState<
    Record<string, { content: string; submissionUrl: string }>
  >({});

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
      setAssignmentDrafts((current) => {
        const next = { ...current };
        for (const assignment of result.course.assignments ?? []) {
          if (!next[assignment.id]) {
            const sub = assignment.submissions?.[0];
            next[assignment.id] = {
              content: sub?.content ?? "",
              submissionUrl: sub?.submissionUrl ?? "",
            };
          }
        }
        return next;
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
  }, [selectedLesson?.id, selectedLesson?.hasVideo, videoRetryCount]);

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

  async function submitQuiz(quizId: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const answers = quizAnswers[quizId] ?? {};
      const result = await customerRequest<QuizAttemptResult>(
        `learning/quizzes/${encodeURIComponent(quizId)}/attempt`,
        {
          method: "POST",
          body: JSON.stringify({ answers }),
        },
      );
      setQuizResults((current) => ({ ...current, [quizId]: result }));
      setNotice(
        result.passed
          ? `Quiz passed with ${result.score}%!`
          : `Quiz scored ${result.score}%. Review the feedback below and try again.`,
      );
      await loadCourse();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Quiz could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  async function submitAssignment(assignmentId: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const draft = assignmentDrafts[assignmentId] ?? { content: "", submissionUrl: "" };
    if (!draft.content.trim() && !draft.submissionUrl.trim()) {
      setError("Enter a written response or a submission URL.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await customerRequest(
        `learning/assignments/${encodeURIComponent(assignmentId)}/submit`,
        {
          method: "POST",
          body: JSON.stringify({
            content: draft.content.trim() || undefined,
            submissionUrl: draft.submissionUrl.trim() || undefined,
          }),
        },
      );
      setNotice("Assignment submitted for instructor review.");
      await loadCourse();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Assignment could not be submitted.");
    } finally {
      setBusy(false);
    }
  }

  const quizzes = enrollment?.course.quizzes ?? [];
  const assignments = enrollment?.course.assignments ?? [];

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

            <div className="commerce-tabs" role="tablist" aria-label="Course sections">
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "lessons"}
                className={activeView === "lessons" ? "active" : ""}
                onClick={() => setActiveView("lessons")}
              >
                Lessons <span>{lessons.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "quizzes"}
                className={activeView === "quizzes" ? "active" : ""}
                onClick={() => setActiveView("quizzes")}
              >
                Quizzes <span>{quizzes.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "assignments"}
                className={activeView === "assignments" ? "active" : ""}
                onClick={() => setActiveView("assignments")}
              >
                Assignments <span>{assignments.length}</span>
              </button>
            </div>

            {activeView === "lessons" && (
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
                          <div className="learning-content-empty" role="status">
                            <p>{videoLoading ? "Preparing secure video…" : "Secure video is unavailable or still processing."}</p>
                            {!videoLoading && (
                              <button
                                type="button"
                                className="commerce-link-button"
                                onClick={() => setVideoRetryCount((c) => c + 1)}
                              >
                                Retry video stream
                              </button>
                            )}
                          </div>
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
                    <p className="learning-content-empty">Lessons for this course will appear here once published.</p>
                  )}
                </section>
              </div>
            )}

            {activeView === "quizzes" && (
              <section className="commerce-record-list" aria-label="Course quizzes">
                {quizzes.length === 0 ? (
                  <div className="commerce-empty">No quizzes have been added to this course yet.</div>
                ) : (
                  quizzes.map((quiz) => {
                    const lastAttempt = quiz.attempts?.[0];
                    const result = quizResults[quiz.id];
                    return (
                      <article className="commerce-record" key={quiz.id}>
                        <div className="commerce-record-head">
                          <span>QUIZ · PASSING SCORE {quiz.passingScore}%</span>
                          {lastAttempt && (
                            <span className="commerce-status">
                              Best/Latest: {lastAttempt.score}% ({lastAttempt.passed ? "PASSED" : "RETRY"})
                            </span>
                          )}
                        </div>
                        <h2>{quiz.title}</h2>
                        {quiz.description && <p>{quiz.description}</p>}
                        <form className="lms-quiz-form" onSubmit={(event) => void submitQuiz(quiz.id, event)}>
                          {quiz.questions.map((question, qIndex) => {
                            const opts = normalizeOptions(question.options);
                            const breakdown = result?.breakdown?.find((b) => b.questionId === question.id);
                            return (
                              <fieldset className="lms-question" key={question.id}>
                                <legend>
                                  {qIndex + 1}. {question.prompt}
                                </legend>
                                <div className="lms-options">
                                  {opts.map((opt) => (
                                    <label key={opt} className="lms-option-label">
                                      <input
                                        type="radio"
                                        name={`quiz-${quiz.id}-q-${question.id}`}
                                        value={opt}
                                        checked={quizAnswers[quiz.id]?.[question.id] === opt}
                                        onChange={() =>
                                          setQuizAnswers((current) => ({
                                            ...current,
                                            [quiz.id]: {
                                              ...(current[quiz.id] ?? {}),
                                              [question.id]: opt,
                                            },
                                          }))
                                        }
                                        required
                                      />
                                      <span>{opt}</span>
                                    </label>
                                  ))}
                                </div>
                                {breakdown && (
                                  <p className={breakdown.isCorrect ? "commerce-message" : "commerce-error"}>
                                    {breakdown.isCorrect
                                      ? "Correct!"
                                      : `Correct answer: ${breakdown.correctAnswer}`}
                                    {breakdown.explanation ? ` — ${breakdown.explanation}` : ""}
                                  </p>
                                )}
                              </fieldset>
                            );
                          })}
                          <button className="commerce-button" type="submit" disabled={busy}>
                            {busy ? "Grading…" : "Submit quiz answers"}
                          </button>
                        </form>
                      </article>
                    );
                  })
                )}
              </section>
            )}

            {activeView === "assignments" && (
              <section className="commerce-record-list" aria-label="Course assignments">
                {assignments.length === 0 ? (
                  <div className="commerce-empty">No assignments have been added to this course yet.</div>
                ) : (
                  assignments.map((assignment) => {
                    const submission = assignment.submissions?.[0];
                    const draft = assignmentDrafts[assignment.id] ?? { content: "", submissionUrl: "" };
                    return (
                      <article className="commerce-record" key={assignment.id}>
                        <div className="commerce-record-head">
                          <span>ASSIGNMENT · MAX {assignment.maxScore} PTS</span>
                          <span className="commerce-status">
                            {submission ? submission.status : "NOT SUBMITTED"}
                          </span>
                        </div>
                        <h2>{assignment.title}</h2>
                        <p>{assignment.instructions}</p>
                        {assignment.dueDate && (
                          <p className="studio-muted">
                            Due: {new Date(assignment.dueDate).toLocaleDateString()}
                          </p>
                        )}
                        {submission?.status === "GRADED" && (
                          <div className="commerce-message" style={{ marginBottom: 12 }}>
                            <strong>Score: {submission.score} / {assignment.maxScore}</strong>
                            {submission.feedback && <p style={{ margin: "6px 0 0" }}>{submission.feedback}</p>}
                          </div>
                        )}
                        <form
                          className="studio-form"
                          onSubmit={(event) => void submitAssignment(assignment.id, event)}
                        >
                          <label className="studio-field wide">
                            Submission link (GitHub, Drive, Loom, etc.)
                            <input
                              type="url"
                              value={draft.submissionUrl}
                              onChange={(event) =>
                                setAssignmentDrafts((current) => ({
                                  ...current,
                                  [assignment.id]: { ...draft, submissionUrl: event.target.value },
                                }))
                              }
                              placeholder="https://..."
                            />
                          </label>
                          <label className="studio-field wide">
                            Written solution / notes
                            <textarea
                              rows={4}
                              value={draft.content}
                              onChange={(event) =>
                                setAssignmentDrafts((current) => ({
                                  ...current,
                                  [assignment.id]: { ...draft, content: event.target.value },
                                }))
                              }
                            />
                          </label>
                          <button className="commerce-button" type="submit" disabled={busy}>
                            {busy ? "Submitting…" : submission ? "Update submission" : "Submit assignment"}
                          </button>
                        </form>
                      </article>
                    );
                  })
                )}
              </section>
            )}

            {enrollment.certificate && (
              <div className="learning-certificate" style={{ marginTop: 24 }}>
                <span>COURSE CERTIFICATE</span>
                <strong>{enrollment.certificate.certificateCode}</strong>
                <small>
                  Issued {new Date(enrollment.certificate.issuedAt).toLocaleDateString()} ·{" "}
                  <Link href={`/certificates/verify/${encodeURIComponent(enrollment.certificate.certificateCode)}`}>
                    Verify publicly ↗
                  </Link>
                </small>
              </div>
            )}
          </>
        ) : null}
      </div>
    </main>
  );
}
