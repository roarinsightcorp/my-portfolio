import Link from "next/link";

export default function NotFound() {
  return (
    <section className="px-5 py-24 md:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <p className="font-display text-sm font-bold uppercase tracking-[0.22em] text-cyan">404</p>
        <h1 className="mt-4 text-4xl font-black text-white md:text-5xl">Page not found</h1>
        <p className="mt-4 text-steel">
          The page you are looking for is not part of the RoarInsight Phase 1 structure yet.
        </p>
        <Link
          className="mt-8 inline-flex rounded-md bg-cyan px-5 py-3 text-sm font-semibold text-ink transition hover:bg-mist"
          href="/"
        >
          Back to Home
        </Link>
      </div>
    </section>
  );
}
