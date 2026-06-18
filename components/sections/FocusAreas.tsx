import { Badge } from "@/components/ui/Badge";
import { SectionHeader } from "@/components/ui/SectionHeader";

const focusAreas = [
  { title: "AI", text: "Applied systems, intelligent workflows, and human-centered tools.", tone: "cyan" },
  { title: "Robotics", text: "Sensors, control logic, automation, and learning prototypes.", tone: "green" },
  { title: "Cybersecurity", text: "Secure thinking, defensive practice, and builder-friendly guidance.", tone: "amber" },
  { title: "Web/API Systems", text: "Frontend platforms, backend foundations, and clean integration patterns.", tone: "violet" },
  { title: "Education Technology", text: "Teaching resources, technical writing, and practical learning paths.", tone: "cyan" },
] as const;

export function FocusAreas() {
  return (
    <section className="border-y border-steel/15 bg-ink/45 px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Focus Areas"
          title="A practical technology portfolio with room to become a platform."
          description="Phase 1 keeps the experience clear and credible while setting up the content structure for deeper projects, articles, and services later."
        />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {focusAreas.map((area) => (
            <div className="surface rounded-lg p-5" key={area.title}>
              <Badge tone={area.tone}>{area.title}</Badge>
              <p className="mt-4 text-sm leading-6 text-steel">{area.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
