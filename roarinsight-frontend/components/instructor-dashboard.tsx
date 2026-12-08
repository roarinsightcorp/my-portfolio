"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { customerRequest } from "@/lib/customer-api";

type Lesson = {
  id: string;
  slug: string;
  title: string;
  contentType: string;
  durationMinutes: number;
};

type CourseModule = {
  id: string;
  title: string;
  lessons: Lesson[];
};

type InstructorCourse = {
  id: string;
  slug: string;
  title: string;
  shortSummary: string;
  track: string;
  level: string;
  status: string;
  modules: CourseModule[];
  _count: { enrollments: number; assignments: number };
};

type Submission = {
  id: string;
  status: string;
  submittedAt: string;
  submissionUrl?: string | null;
  content?: string | null;
  score?: number | null;
  feedback?: string | null;
  assignment: {
    title: string;
    maxScore: number;
    course: { id: string; title: string };
  };
  student: {
    username: string;
    profile?: { firstName: string; lastName: string } | null;
  };
};

type CourseDraft = {
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  track: string;
};

function messageOf(error: unknown, fallback: string) {
  return error instanceof Error ? error.message : fallback;
}

function CourseCard({
  course,
  onAddModule,
  onAddLesson,
  onToggleStatus,
  busy,
}: {
  course: InstructorCourse;
  onAddModule: (courseId: string, title: string) => Promise<boolean>;
  onAddLesson: (moduleId: string, lesson: { slug: string; title: string; content: string }) => Promise<boolean>;
  onToggleStatus: (course: InstructorCourse) => Promise<void>;
  busy: boolean;
}) {
  const [moduleTitle, setModuleTitle] = useState("");

  async function submitModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onAddModule(course.id, moduleTitle.trim())) setModuleTitle("");
  }

  return (
    <article className="portal-identity-card studio-record">
      <div className="studio-heading">
        <div>
          <h3>{course.title}</h3>
          <p>{course.track} · {course.level} · {course.status.replaceAll("_", " ")}</p>
        </div>
        <button
          type="button"
          className="commerce-link-button"
          onClick={() => void onToggleStatus(course)}
          disabled={busy}
        >
          {course.status === "PUBLISHED" ? "Return to draft" : "Publish course"}
        </button>
      </div>
      <p className="studio-muted">{course.shortSummary}</p>
      <div className="portal-order-meta">
        <span>{course._count.enrollments} learners</span>
        <span>{course._count.assignments} assignments</span>
        <span>{course.modules.length} modules</span>
      </div>

      <div className="studio-subsection">
        <h4>Course content</h4>
        {course.modules.map((module) => (
          <div className="studio-module" key={module.id}>
            <strong>{module.title}</strong>
            <div className="studio-lesson-list">
              {module.lessons.map((lesson) => (
                <div className="studio-lesson" key={lesson.id}>
                  <span>{lesson.title}</span>
                  <small>{lesson.durationMinutes} min · {lesson.contentType.toLowerCase()}</small>
                </div>
              ))}
            </div>
            <LessonComposer
              onSave={(lesson) => onAddLesson(module.id, lesson)}
              busy={busy}
            />
          </div>
        ))}
        <form className="studio-inline-form" onSubmit={(event) => void submitModule(event)}>
          <label className="studio-field">
            Add a module
            <input
              value={moduleTitle}
              onChange={(event) => setModuleTitle(event.target.value)}
              placeholder="Module title"
              required
            />
          </label>
          <button className="admin-secondary-button" type="submit" disabled={busy}>Add module</button>
        </form>
      </div>
    </article>
  );
}

function LessonComposer({
  onSave,
  busy,
}: {
  onSave: (lesson: { slug: string; title: string; content: string }) => Promise<boolean>;
  busy: boolean;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  async function submitLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (await onSave({ slug, title: title.trim(), content: content.trim() })) {
      setTitle("");
      setContent("");
    }
  }

  return (
    <form className="studio-inline-form" onSubmit={(event) => void submitLesson(event)}>
      <label className="studio-field">
        Add a lesson
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Lesson title" required />
      </label>
      <label className="studio-field">
        Lesson content
        <input value={content} onChange={(event) => setContent(event.target.value)} placeholder="Lesson text or resource URL" required />
      </label>
      <button className="admin-secondary-button" type="submit" disabled={busy}>Add lesson</button>
    </form>
  );
}

function SubmissionCard({
  submission,
  onGrade,
  busy,
}: {
  submission: Submission;
  onGrade: (submissionId: string, score: number, feedback: string) => Promise<void>;
  busy: boolean;
}) {
  const [score, setScore] = useState(String(submission.score ?? ""));
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const studentName = submission.student.profile
    ? `${submission.student.profile.firstName} ${submission.student.profile.lastName}`.trim()
    : submission.student.username;

  async function submitGrade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const numericScore = Number(score);
    if (!Number.isInteger(numericScore) || numericScore < 0 || numericScore > submission.assignment.maxScore) return;
    await onGrade(submission.id, numericScore, feedback.trim());
  }

  return (
    <article className="studio-submission">
      <div>
        <h3>{submission.assignment.title}</h3>
        <p>{submission.assignment.course.title} · {studentName} · Submitted {new Date(submission.submittedAt).toLocaleDateString()}</p>
        {submission.content && <p>{submission.content}</p>}
        {submission.submissionUrl && <a className="portal-inline-link" href={submission.submissionUrl} target="_blank" rel="noreferrer">Open submission ↗</a>}
      </div>
      <form className="studio-submission-form" onSubmit={(event) => void submitGrade(event)}>
        <label className="studio-field">
          Score
          <input type="number" min={0} max={submission.assignment.maxScore} value={score} onChange={(event) => setScore(event.target.value)} required />
        </label>
        <label className="studio-field">
          Feedback
          <input value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Feedback for the learner" />
        </label>
        <button className="admin-secondary-button" type="submit" disabled={busy}>{submission.status === "GRADED" ? "Update grade" : "Submit grade"}</button>
      </form>
    </article>
  );
}

export function InstructorDashboardPage() {
  const [courses, setCourses] = useState<InstructorCourse[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [courseDraft, setCourseDraft] = useState<CourseDraft>({
    slug: "",
    title: "",
    shortSummary: "",
    description: "",
    track: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [courseList, submissionList] = await Promise.all([
        customerRequest<InstructorCourse[]>("learning/instructor/courses"),
        customerRequest<Submission[]>("learning/instructor/submissions"),
      ]);
      setCourses(courseList);
      setSubmissions(submissionList);
    } catch (requestError) {
      setError(messageOf(requestError, "Your instructor workspace could not be loaded."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  async function createCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await customerRequest("learning/courses", {
        method: "POST",
        body: JSON.stringify({
          ...courseDraft,
          isFree: true,
          status: "DRAFT",
        }),
      });
      setCourseDraft({ slug: "", title: "", shortSummary: "", description: "", track: "" });
      setNotice("Course draft created.");
      await loadWorkspace();
    } catch (requestError) {
      setError(messageOf(requestError, "The course could not be created."));
    } finally {
      setBusy(false);
    }
  }

  async function addModule(courseId: string, title: string): Promise<boolean> {
    if (!title) return false;
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/courses/${encodeURIComponent(courseId)}/modules`, {
        method: "POST",
        body: JSON.stringify({ title }),
      });
      setNotice("Course module added.");
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(messageOf(requestError, "The module could not be added."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addLesson(
    moduleId: string,
    lesson: { slug: string; title: string; content: string },
  ): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/modules/${encodeURIComponent(moduleId)}/lessons`, {
        method: "POST",
        body: JSON.stringify({ ...lesson, contentType: "ARTICLE" }),
      });
      setNotice("Lesson added.");
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(messageOf(requestError, "The lesson could not be added."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function toggleCourseStatus(course: InstructorCourse) {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/instructor/courses/${encodeURIComponent(course.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ status: course.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }),
      });
      setNotice(course.status === "PUBLISHED" ? "Course returned to draft." : "Course published.");
      await loadWorkspace();
    } catch (requestError) {
      setError(messageOf(requestError, "The course status could not be changed."));
    } finally {
      setBusy(false);
    }
  }

  async function gradeSubmission(submissionId: string, score: number, feedback: string) {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/submissions/${encodeURIComponent(submissionId)}/grade`, {
        method: "PATCH",
        body: JSON.stringify({ score, feedback }),
      });
      setNotice("Learner submission graded.");
      await loadWorkspace();
    } catch (requestError) {
      setError(messageOf(requestError, "The submission could not be graded."));
    } finally {
      setBusy(false);
    }
  }

  const learnerCount = courses.reduce((total, course) => total + course._count.enrollments, 0);
  const pendingCount = submissions.filter((submission) => submission.status !== "GRADED").length;

  return (
    <main className="portal-page">
      <header className="portal-header">
        <Link className="portal-brand" href="/"><span className="portal-brand-mark" aria-hidden="true">R</span><span>RoarInsightCorp<small>INSTRUCTOR STUDIO</small></span></Link>
        <nav className="portal-nav" aria-label="Instructor navigation">
          <Link href="/account">Account</Link>
          <Link href="/academy">Academy</Link>
          <Link href="/author">Author studio</Link>
        </nav>
      </header>
      <div className="portal-shell">
        <section className="portal-hero">
          <div>
            <p className="portal-eyebrow">FUTURE TECH ACADEMY · INSTRUCTOR VIEW</p>
            <h1>Build courses learners can use.</h1>
            <p>Create and organize your course content, publish updates, and give each learner useful feedback.</p>
          </div>
        </section>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        <section className="portal-stat-grid" aria-label="Instructor summary">
          <SummaryCard label="Your courses" value={courses.length} />
          <SummaryCard label="Learners" value={learnerCount} />
          <SummaryCard label="To grade" value={pendingCount} />
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">COURSE STUDIO</p><h2>Create a course</h2></div></div>
          <form className="portal-identity-card studio-form" onSubmit={(event) => void createCourse(event)}>
            <label className="studio-field">Course title<input value={courseDraft.title} onChange={(event) => setCourseDraft({ ...courseDraft, title: event.target.value })} required /></label>
            <label className="studio-field">URL slug<input value={courseDraft.slug} onChange={(event) => setCourseDraft({ ...courseDraft, slug: event.target.value })} required /></label>
            <label className="studio-field">Track<input value={courseDraft.track} onChange={(event) => setCourseDraft({ ...courseDraft, track: event.target.value })} placeholder="Software development" required /></label>
            <label className="studio-field">Short summary<input value={courseDraft.shortSummary} onChange={(event) => setCourseDraft({ ...courseDraft, shortSummary: event.target.value })} required /></label>
            <label className="studio-field wide">Course description<textarea rows={4} value={courseDraft.description} onChange={(event) => setCourseDraft({ ...courseDraft, description: event.target.value })} required /></label>
            <button className="admin-primary-button" type="submit" disabled={busy}>Create course draft</button>
          </form>
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">YOUR CONTENT</p><h2>Courses</h2></div><button className="commerce-link-button" type="button" onClick={() => void loadWorkspace()} disabled={loading}>Refresh</button></div>
          {loading ? <div className="portal-empty">Loading your courses…</div> : courses.length ? (
            courses.map((course) => (
              <CourseCard key={course.id} course={course} onAddModule={addModule} onAddLesson={addLesson} onToggleStatus={toggleCourseStatus} busy={busy} />
            ))
          ) : <div className="portal-empty">You have not created a course yet.</div>}
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">LEARNER SUPPORT</p><h2>Assignment submissions</h2></div></div>
          {loading ? <div className="portal-empty">Loading submissions…</div> : submissions.length ? (
            <div className="studio-submission-list">
              {submissions.map((submission) => <SubmissionCard key={submission.id} submission={submission} onGrade={gradeSubmission} busy={busy} />)}
            </div>
          ) : <div className="portal-empty">No learner submissions are waiting for you.</div>}
        </section>
      </div>
    </main>
  );
}

function SummaryCard({ label, value }: { label: string; value: number }) {
  return <article className="portal-stat-card"><span>{label}</span><strong>{value}</strong></article>;
}
