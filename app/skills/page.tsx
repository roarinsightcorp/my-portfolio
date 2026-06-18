import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";

type SkillGroup = {
  group: string;
  skills: string[];
};

const skillGroups: SkillGroup[] = [
  { group: "Programming", skills: ["TypeScript", "Python", "JavaScript", "React", "Next.js"] },
  { group: "AI / Machine Learning", skills: ["Prompt design", "Applied AI tools", "Model workflows", "Automation"] },
  { group: "Backend / APIs", skills: ["REST APIs", "Validation", "Authentication", "Structured data"] },
  { group: "Databases", skills: ["PostgreSQL", "Schema design", "Content modeling", "Data workflows"] },
  { group: "Cybersecurity", skills: ["Threat modeling", "Secure defaults", "Network basics", "Defensive practice"] },
  { group: "Robotics", skills: ["Control logic", "Sensors", "Microcontrollers", "Prototyping"] },
  { group: "Tools", skills: ["Git", "Vercel", "Markdown", "MDX", "Technical documentation"] },
  { group: "Teaching", skills: ["Tutorial writing", "Concept breakdowns", "Curriculum thinking", "Mentorship"] },
];

export const metadata = {
  title: "Skills",
};

export default function SkillsPage() {
  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Skills"
          title="Grouped by domain, designed for scanning."
          description="The skills page should help visitors quickly understand your technical range without feeling like a long resume dump."
        />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {skillGroups.map(({ group, skills }) => (
            <Card key={group}>
              <h2 className="text-xl font-bold text-white">{group}</h2>
              <ul className="mt-5 space-y-3">
                {skills.map((skill) => (
                  <li className="rounded-md bg-navy px-3 py-2 text-sm text-steel" key={skill}>
                    {skill}
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
