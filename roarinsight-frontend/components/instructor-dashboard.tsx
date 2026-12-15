"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { customerRequest } from "@/lib/customer-api";
import { usePrivilegedSessionGuard, useRequiredRoleSession } from "@/lib/privileged-session-guard";

type Lesson = {
  id: string;
  slug: string;
  title: string;
  contentType: string;
  content?: string | null;
  hasVideo?: boolean;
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
  quizzes?: { id: string; title: string; passingScore: number; _count: { questions: number } }[];
  assignments?: { id: string; title: string; maxScore: number; dueDate?: string | null }[];
  _count: { enrollments: number; assignments: number; quizzes?: number };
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

function InstructorLessonVideoUpload({
  lessonId,
  hasVideo,
  onUploaded,
}: {
  lessonId: string;
  hasVideo?: boolean;
  onUploaded: () => Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");

  async function upload() {
    if (!file) return;
    setBusy(true);
    setStatus("");
    try {
      const ticket = await customerRequest<{ uploadUrl: string }>(
        `learning/lessons/${encodeURIComponent(lessonId)}/video/upload-url`,
        {
          method: "POST",
          body: JSON.stringify({ filename: file.name }),
        },
      );
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(ticket.uploadUrl, { method: "POST", body: formData });
      if (!res.ok) throw new Error("Video upload failed.");
      setFile(null);
      setStatus("Video uploaded.");
      await onUploaded();
    } catch (err) {
      setStatus(messageOf(err, "Video upload unavailable."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="instructor-video-inline">
      <span>{hasVideo ? "✓ Video attached" : "No video"}</span>
      <input
        type="file"
        accept="video/*"
        aria-label="Lesson video file"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        className="admin-secondary-button"
        disabled={!file || busy}
        onClick={() => void upload()}
      >
        {busy ? "Uploading…" : hasVideo ? "Replace video" : "Upload video"}
      </button>
      {status && <small>{status}</small>}
    </div>
  );
}

function CourseCard({
  course,
  onAddModule,
  onDeleteModule,
  onAddLesson,
  onDeleteLesson,
  onCreateQuiz,
  onCreateAssignment,
  onToggleStatus,
  onRefresh,
  busy,
}: {
  course: InstructorCourse;
  onAddModule: (courseId: string, title: string) => Promise<boolean>;
  onDeleteModule: (moduleId: string) => Promise<void>;
  onAddLesson: (moduleId: string, lesson: { slug: string; title: string; content: string; contentType: string }) => Promise<boolean>;
  onDeleteLesson: (lessonId: string) => Promise<void>;
  onCreateQuiz: (
    courseId: string,
    quiz: {
      title: string;
      passingScore: number;
      questions: { prompt: string; options: string[]; correctAnswer: string; explanation?: string }[];
    },
  ) => Promise<boolean>;
  onCreateAssignment: (
    courseId: string,
    assignment: { title: string; instructions: string; maxScore: number },
  ) => Promise<boolean>;
  onToggleStatus: (course: InstructorCourse) => Promise<void>;
  onRefresh: () => Promise<void>;
  busy: boolean;
}) {
  const [moduleTitle, setModuleTitle] = useState("");
  const [quizTitle, setQuizTitle] = useState("");
  const [quizPrompt, setQuizPrompt] = useState("");
  const [quizOptions, setQuizOptions] = useState("");
  const [quizCorrect, setQuizCorrect] = useState("");
  const [quizExplanation, setQuizExplanation] = useState("");
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentInstructions, setAssignmentInstructions] = useState("");
  const [assignmentMaxScore, setAssignmentMaxScore] = useState("100");

  async function submitModule(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (await onAddModule(course.id, moduleTitle.trim())) setModuleTitle("");
  }

  async function submitQuiz(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const options = quizOptions
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (!options.length) return;
    const ok = await onCreateQuiz(course.id, {
      title: quizTitle.trim(),
      passingScore: 70,
      questions: [
        {
          prompt: quizPrompt.trim(),
          options,
          correctAnswer: quizCorrect.trim() || options[0],
          explanation: quizExplanation.trim() || undefined,
        },
      ],
    });
    if (ok) {
      setQuizTitle("");
      setQuizPrompt("");
      setQuizOptions("");
      setQuizCorrect("");
      setQuizExplanation("");
    }
  }

  async function submitAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await onCreateAssignment(course.id, {
      title: assignmentTitle.trim(),
      instructions: assignmentInstructions.trim(),
      maxScore: Number(assignmentMaxScore) || 100,
    });
    if (ok) {
      setAssignmentTitle("");
      setAssignmentInstructions("");
    }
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
        <span>{course._count.quizzes ?? course.quizzes?.length ?? 0} quizzes</span>
        <span>{course.modules.length} modules</span>
      </div>

      <div className="studio-subsection">
        <h4>Course modules &amp; lessons</h4>
        {course.modules.map((module) => (
          <div className="studio-module" key={module.id}>
            <div className="studio-heading">
              <strong>{module.title}</strong>
              <button
                type="button"
                className="commerce-link-button"
                disabled={busy}
                onClick={() => void onDeleteModule(module.id)}
              >
                Remove module
              </button>
            </div>
            <div className="studio-lesson-list">
              {module.lessons.map((lesson) => (
                <div className="studio-lesson" key={lesson.id} style={{ flexDirection: "column", alignItems: "stretch", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <span>{lesson.title}</span>
                    <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                      <small>{lesson.durationMinutes} min · {lesson.contentType.toLowerCase()}</small>
                      <button
                        type="button"
                        className="commerce-link-button"
                        disabled={busy}
                        onClick={() => void onDeleteLesson(lesson.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <InstructorLessonVideoUpload
                    lessonId={lesson.id}
                    hasVideo={lesson.hasVideo}
                    onUploaded={onRefresh}
                  />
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

      <div className="studio-subsection">
        <h4>Quizzes ({course.quizzes?.length ?? 0})</h4>
        {course.quizzes?.map((quiz) => (
          <div className="studio-lesson" key={quiz.id}>
            <span>{quiz.title}</span>
            <small>{quiz._count.questions} questions · pass {quiz.passingScore}%</small>
          </div>
        ))}
        <form className="studio-form" onSubmit={(event) => void submitQuiz(event)}>
          <label className="studio-field">
            New quiz title
            <input value={quizTitle} onChange={(e) => setQuizTitle(e.target.value)} placeholder="Module 1 check-in" required />
          </label>
          <label className="studio-field">
            Question prompt
            <input value={quizPrompt} onChange={(e) => setQuizPrompt(e.target.value)} placeholder="What keyword defines a function?" required />
          </label>
          <label className="studio-field">
            Options (comma-separated)
            <input value={quizOptions} onChange={(e) => setQuizOptions(e.target.value)} placeholder="def, func, fn, lambda" required />
          </label>
          <label className="studio-field">
            Correct answer (exact option text)
            <input value={quizCorrect} onChange={(e) => setQuizCorrect(e.target.value)} placeholder="def" required />
          </label>
          <label className="studio-field wide">
            Explanation (optional)
            <input value={quizExplanation} onChange={(e) => setQuizExplanation(e.target.value)} placeholder="Why this answer is right" />
          </label>
          <button className="admin-secondary-button" type="submit" disabled={busy}>Add quiz</button>
        </form>
      </div>

      <div className="studio-subsection">
        <h4>Assignments ({course.assignments?.length ?? 0})</h4>
        {course.assignments?.map((assignment) => (
          <div className="studio-lesson" key={assignment.id}>
            <span>{assignment.title}</span>
            <small>Max {assignment.maxScore} pts</small>
          </div>
        ))}
        <form className="studio-form" onSubmit={(event) => void submitAssignment(event)}>
          <label className="studio-field">
            New assignment title
            <input value={assignmentTitle} onChange={(e) => setAssignmentTitle(e.target.value)} placeholder="Capstone build" required />
          </label>
          <label className="studio-field">
            Max score
            <input type="number" min={1} value={assignmentMaxScore} onChange={(e) => setAssignmentMaxScore(e.target.value)} required />
          </label>
          <label className="studio-field wide">
            Instructions
            <textarea rows={2} value={assignmentInstructions} onChange={(e) => setAssignmentInstructions(e.target.value)} required />
          </label>
          <button className="admin-secondary-button" type="submit" disabled={busy}>Add assignment</button>
        </form>
      </div>
    </article>
  );
}

function LessonComposer({
  onSave,
  busy,
}: {
  onSave: (lesson: { slug: string; title: string; content: string; contentType: string }) => Promise<boolean>;
  busy: boolean;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [contentType, setContentType] = useState("ARTICLE");

  async function submitLesson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (await onSave({ slug, title: title.trim(), content: content.trim(), contentType })) {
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
        Format
        <select value={contentType} onChange={(event) => setContentType(event.target.value)}>
          <option value="ARTICLE">Article</option>
          <option value="VIDEO">Video</option>
          <option value="PROJECT">Project</option>
        </select>
      </label>
      <label className="studio-field">
        Lesson content
        <input value={content} onChange={(event) => setContent(event.target.value)} placeholder="Lesson text or resource notes" required />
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
  const access = useRequiredRoleSession(["INSTRUCTOR"]);
  usePrivilegedSessionGuard(access.roles, { endpoint: "/api/auth/logout" });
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
    if (access.status === "allowed") void loadWorkspace();
  }, [access.status, loadWorkspace]);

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

  async function deleteModule(moduleId: string) {
    if (!window.confirm("Delete this module and all its lessons?")) return;
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/modules/${encodeURIComponent(moduleId)}`, { method: "DELETE" });
      setNotice("Module removed.");
      await loadWorkspace();
    } catch (requestError) {
      setError(messageOf(requestError, "The module could not be deleted."));
    } finally {
      setBusy(false);
    }
  }

  async function addLesson(
    moduleId: string,
    lesson: { slug: string; title: string; content: string; contentType: string },
  ): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/modules/${encodeURIComponent(moduleId)}/lessons`, {
        method: "POST",
        body: JSON.stringify(lesson),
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

  async function deleteLesson(lessonId: string) {
    if (!window.confirm("Delete this lesson?")) return;
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/lessons/${encodeURIComponent(lessonId)}`, { method: "DELETE" });
      setNotice("Lesson removed.");
      await loadWorkspace();
    } catch (requestError) {
      setError(messageOf(requestError, "The lesson could not be deleted."));
    } finally {
      setBusy(false);
    }
  }

  async function createQuiz(
    courseId: string,
    quiz: {
      title: string;
      passingScore: number;
      questions: { prompt: string; options: string[]; correctAnswer: string; explanation?: string }[];
    },
  ): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/courses/${encodeURIComponent(courseId)}/quizzes`, {
        method: "POST",
        body: JSON.stringify(quiz),
      });
      setNotice("Quiz added to course.");
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(messageOf(requestError, "The quiz could not be created."));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function createAssignment(
    courseId: string,
    assignment: { title: string; instructions: string; maxScore: number },
  ): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      await customerRequest(`learning/courses/${encodeURIComponent(courseId)}/assignments`, {
        method: "POST",
        body: JSON.stringify(assignment),
      });
      setNotice("Assignment added to course.");
      await loadWorkspace();
      return true;
    } catch (requestError) {
      setError(messageOf(requestError, "The assignment could not be created."));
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

  if (access.status !== "allowed") return <main className="portal-page"><p role="status">Checking instructor access…</p></main>;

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
            <h1>Shape practical learning, lesson by lesson.</h1>
            <p>Organize courses, add modules and lessons, upload private videos, build quizzes &amp; assignments, and grade submissions.</p>
          </div>
        </section>
        {error && <p className="admin-alert" role="alert">{error}</p>}
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        <section className="portal-stat-grid" aria-label="Instructor summary">
          <article className="portal-stat-card"><span>Your courses</span><strong>{courses.length}</strong></article>
          <article className="portal-stat-card"><span>Enrolled learners</span><strong>{learnerCount}</strong></article>
          <article className="portal-stat-card"><span>Pending grades</span><strong>{pendingCount}</strong></article>
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">CREATE</p><h2>New course draft</h2></div></div>
          <form className="portal-identity-card studio-form" onSubmit={(event) => void createCourse(event)}>
            <label className="studio-field">Course title<input value={courseDraft.title} onChange={(e) => setCourseDraft({ ...courseDraft, title: e.target.value, slug: courseDraft.slug || e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") })} required /></label>
            <label className="studio-field">Slug<input value={courseDraft.slug} onChange={(e) => setCourseDraft({ ...courseDraft, slug: e.target.value })} required /></label>
            <label className="studio-field">Track<input value={courseDraft.track} onChange={(e) => setCourseDraft({ ...courseDraft, track: e.target.value })} placeholder="Programming, AI, Robotics…" required /></label>
            <label className="studio-field wide">Short summary<input value={courseDraft.shortSummary} onChange={(e) => setCourseDraft({ ...courseDraft, shortSummary: e.target.value })} required /></label>
            <label className="studio-field wide">Description<textarea rows={3} value={courseDraft.description} onChange={(e) => setCourseDraft({ ...courseDraft, description: e.target.value })} required /></label>
            <button className="admin-primary-button" type="submit" disabled={busy}>Create course draft</button>
          </form>
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">CURRICULUM</p><h2>Your courses</h2></div><button className="commerce-link-button" type="button" onClick={() => void loadWorkspace()} disabled={loading}>Refresh</button></div>
          {loading ? <div className="portal-empty">Loading courses…</div> : courses.length ? (
            <div className="studio-course-list">
              {courses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  onAddModule={addModule}
                  onDeleteModule={deleteModule}
                  onAddLesson={addLesson}
                  onDeleteLesson={deleteLesson}
                  onCreateQuiz={createQuiz}
                  onCreateAssignment={createAssignment}
                  onToggleStatus={toggleCourseStatus}
                  onRefresh={loadWorkspace}
                  busy={busy}
                />
              ))}
            </div>
          ) : <div className="portal-empty">You have not created a course yet.</div>}
        </section>
        <section className="portal-section">
          <div className="portal-section-heading"><div><p className="portal-eyebrow">LEARNER SUPPORT</p><h2>Assignment submissions</h2></div></div>
          {submissions.length ? (
            <div className="studio-submission-list">
              {submissions.map((submission) => (
                <SubmissionCard key={submission.id} submission={submission} onGrade={gradeSubmission} busy={busy} />
              ))}
            </div>
          ) : <div className="portal-empty">No assignment submissions to review yet.</div>}
        </section>
      </div>
    </main>
  );
}
