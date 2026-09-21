import { CalendarDays } from "lucide-react";
import { AvailabilityCard } from "./AvailabilityCard";
import { MeetingTypesCard } from "./MeetingTypesCard";
import { CALENDLY_LINKS } from "@/lib/calendly";

export function MeetingScheduler() {
  return (
    <section className="mt-20">

      <div className="max-w-3xl">
        <h2 className="text-3xl font-bold text-white">
          Schedule a Meeting
        </h2>

        <p className="mt-4 leading-7 text-steel">
          Book consultations, mentorship sessions, project discussions,
          workshops, or research meetings directly on my calendar.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">

        <AvailabilityCard />

        <MeetingTypesCard />

      </div>

      <div className="mt-8 rounded-xl border border-cyan/15 bg-cyan/5 p-8 text-center">

        <CalendarDays className="mx-auto h-12 w-12 text-cyan" />

        <h3 className="mt-5 text-2xl font-bold text-white">
          Ready to Schedule?
        </h3>

        <p className="mt-4 max-w-2xl mx-auto text-steel">
          Meetings include automatic reminders, timezone detection,
          calendar synchronization, and Google Meet links.
        </p>

        <a
            href={CALENDLY_LINKS.quick_consultation}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex rounded-lg bg-cyan px-7 py-4 font-semibold text-black transition hover:opacity-90"
            >
            Book a Meeting
        </a>
      </div>

    </section>
  );
}