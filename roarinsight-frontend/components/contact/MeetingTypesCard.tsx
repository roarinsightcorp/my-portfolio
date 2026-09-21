import { Clock } from "lucide-react";
import { CALENDLY_LINKS } from "@/lib/calendly";

const sessions = [
  {
    duration: "30 Minutes",
    title: "Quick Consultation",
    description: "Short technical discussions, clarifications, or guidance.",
    link: CALENDLY_LINKS.quick_consultation,
  },

  {
    duration: "1 Hour",
    title: "AI / Architecture Design",
    description: "System design, AI solutions, backend architecture.",
    link: CALENDLY_LINKS.ai_architecture,
  },

  {
    duration: "90 Minutes",
    title: "Mentorship Session",
    description: "Career growth, code reviews, and technical coaching.",
    link: CALENDLY_LINKS.mentorship,
  },

  {
    duration: "2 Hours",
    title: "Build With Me",
    description: "Live engineering, debugging, and system building.",
    link: CALENDLY_LINKS.build_with_me,
  },
];

export function MeetingTypesCard() {
  return (
    <div className="rounded-xl border border-steel/15 bg-panel/60 p-6">
      <h3 className="text-xl font-bold text-white">
        Session Types
      </h3>

      <div className="mt-6 space-y-4">
        {sessions.map((session) => (
        <a
                key={session.title}
                href={session.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block"
                >
          <div
            className="rounded-lg border border-steel/10 bg-navy/50 p-4"
          >
            <div className="flex items-center gap-2 text-cyan">
              <Clock className="h-4 w-4" />

              <span className="text-sm font-semibold">
                {session.duration}
              </span>
            </div>

            <h4 className="mt-3 font-semibold text-white">
              {session.title}
            </h4>

            <p className="mt-2 text-sm leading-6 text-steel">
              {session.description}
            </p>
          </div>
        </a>
        ))}
      </div>
    </div>
  );
}