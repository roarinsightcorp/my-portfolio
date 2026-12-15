"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { apiRequest, Currency, formatPrice } from "@/lib/api";
import { CatalogViewTracker } from "@/components/catalog-view-tracker";
import { trackAnalyticsAction } from "@/lib/analytics";
import {
  CustomerApiError,
  customerRequest,
  initializeInvoicePayment,
} from "@/lib/customer-api";

type Course = {
  id: string;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  track: string;
  level: string;
  ageGroup?: string | null;
  priceNgn: number;
  priceUsd: number;
  isFree: boolean;
  thumbnail?: string | null;
  instructor?: { username: string } | null;
  _count?: { modules: number; enrollments: number };
};

type CourseOrder = {
  invoice: { id: string; amountDue: number };
  order: { orderNumber: string };
};

export function AcademyPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [loading, setLoading] = useState(true);
  const [busyCourse, setBusyCourse] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<Course[]>("/learning/courses")
      .then((result) => {
        if (active) setCourses(result);
      })
      .catch((requestError: unknown) => {
        if (active) {
          setError(requestError instanceof Error ? requestError.message : "Courses could not load.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function orderCourse(course: Course) {
    setBusyCourse(course.id);
    setError("");
    setNotice("");
    setNeedsSignIn(false);
    let orderCreated = false;
    try {
      if (course.isFree) {
        await customerRequest(
          `learning/courses/${encodeURIComponent(course.id)}/enroll`,
          { method: "POST" },
        );
        trackAnalyticsAction("COURSE_ENROLLED", { courseId: course.id, accessType: "free" });
        setNotice(`You’re enrolled in ${course.title}.`);
        return;
      }

      const result = await customerRequest<CourseOrder>(
        `commerce/courses/${encodeURIComponent(course.id)}/order?currency=${currency}`,
        { method: "POST" },
      );
      orderCreated = true;
      trackAnalyticsAction("CHECKOUT_STARTED", { productType: "course", courseId: course.id, currency });
      if (result.invoice.amountDue <= 0) {
        setNotice(`Your course order ${result.order.orderNumber} is ready.`);
        return;
      }
      await initializeInvoicePayment(result.invoice.id);
    } catch (requestError) {
      if (requestError instanceof CustomerApiError && requestError.status === 401) {
        setNeedsSignIn(true);
      }
      if (orderCreated) {
        setNotice("Your course order and invoice were created, but checkout did not open.");
      }
      setError(requestError instanceof Error ? requestError.message : "Course checkout could not start.");
    } finally {
      setBusyCourse("");
    }
  }

  return (
    <main className="commerce-page">
      <header className="commerce-header">
        <Link href="/" className="commerce-brand">RoarInsight<span>FUTURE TECH ACADEMY</span></Link>
        <nav aria-label="Academy navigation">
          <Link href="/">Home</Link>
          <Link href="/shop">Digital shop</Link>
          <Link href="/cart">Cart</Link>
          <Link href="/account">Account</Link>
        </nav>
      </header>
      <section className="commerce-shell">
        <p className="commerce-eyebrow">LEARN BY BUILDING</p>
        <h1 className="commerce-title">Skills for what comes next.</h1>
        <div className="commerce-toolbar">
          <p>Practical learning from Future Tech Academy.</p>
          <div className="commerce-currency" aria-label="Course currency">
            {(["NGN", "USD"] as Currency[]).map((value) => (
              <button type="button" key={value} className={currency === value ? "selected" : ""} onClick={() => setCurrency(value)}>
                {value}
              </button>
            ))}
          </div>
        </div>
        {error && <p className="commerce-error" role="alert">{error}</p>}
        {needsSignIn && <p className="commerce-error" role="alert">Sign in to enroll. <Link href="/login">Sign in</Link></p>}
        {notice && <p className="commerce-message" role="status">{notice} <Link href="/account">View your account</Link></p>}
        {loading ? (
          <div className="commerce-empty">Loading academy courses…</div>
        ) : courses.length ? (
          <div className="commerce-course-grid">
            {courses.map((course) => {
              const amount = currency === "NGN" ? course.priceNgn : course.priceUsd;
              return (
                <article className="commerce-course-card" key={course.id}>
                  <CatalogViewTracker
                    entityType="Course"
                    entityId={course.id}
                    eventType="COURSE_VIEW"
                  />
                  <div className="commerce-course-art" aria-hidden="true">
                    {course.thumbnail ? <Image src={course.thumbnail} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized /> : <span>FT<span> / ACADEMY</span></span>}
                    <small>{course.track}</small>
                  </div>
                  <div className="commerce-course-copy">
                    <div className="commerce-course-meta"><span>{course.level}</span><span>{course._count?.modules ?? 0} modules</span></div>
                    <h2>
                      <Link href={`/academy/${encodeURIComponent(course.slug)}`}>
                        {course.title}
                      </Link>
                    </h2>
                    <p>{course.shortSummary}</p>
                    <div className="commerce-course-foot">
                      <strong>{course.isFree ? "Free" : formatPrice(amount, currency)}</strong>
                      {course.instructor?.username && <small>By {course.instructor.username}</small>}
                    </div>
                    <button className="commerce-button" type="button" onClick={() => void orderCourse(course)} disabled={busyCourse === course.id}>
                      {busyCourse === course.id ? "Preparing…" : course.isFree ? "Enroll free" : "Enroll & pay"}
                    </button>
                    {course.ageGroup && <small className="commerce-course-age">Designed for {course.ageGroup}</small>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="commerce-empty">No published courses are available yet.</div>
        )}
      </section>
    </main>
  );
}
