/*import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";

const values = [
  "Practical intelligence over hype",
  "Clear teaching for complex systems",
  "Security-aware engineering habits",
  "Tools that help real people work better",
];

export const metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="About"
          title="RoarInsight is a technical identity built around useful systems and clear education."
          description="The long-term direction is a technology platform that blends AI, software, robotics, cybersecurity, and teaching into practical resources and products."
        />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Card>
            <Badge>Positioning</Badge>
            <h2 className="mt-5 text-2xl font-bold text-white">Computer scientist, builder, educator.</h2>
            <p className="mt-4 leading-7 text-steel">
              RoarInsight presents a professional technology profile for building software, exploring AI,
              teaching technical concepts, and shaping ideas into useful prototypes. Phase 1 focuses on
              clarity: who you are, what you build, what you understand, and where people can go next.
            </p>
            <p className="mt-4 leading-7 text-steel">
              The site is intentionally content-driven first, so projects and articles can be added without
              needing a database or custom backend right away.
            </p>
          </Card>
          <Card>
            <Badge tone="violet">Values</Badge>
            <ul className="mt-5 space-y-4">
              {values.map((value) => (
                <li className="rounded-md border border-steel/15 bg-navy/55 p-4 text-sm text-mist" key={value}>
                  {value}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </section>
  );
}
*/


import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
import Image from "next/image";

const values = [
  "Practical intelligence over hype",
  "Clear teaching for complex systems",
  "Security-aware engineering habits",
  "Tools that help real people work better",
];

const principles = [
  "Systems > isolated skills",
  "Learning must produce real output",
  "Simplicity is engineered, not assumed",
  "AI is a co-builder, not a shortcut",
];

export const metadata = {
  title: "About",
};

export default function AboutPage() {
  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="About"
          title="RoarInsight is a systems-driven learning and technology ecosystem."
          description="We build software, AI systems, cybersecurity frameworks, and structured education environments that turn learners into builders."
        />

        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          
          {/* 🧠 Identity Layer */}
          <Card>
            <Badge>Identity</Badge>

            <h2 className="mt-5 text-2xl font-bold text-white">
              Computer Scientist • Builder • Educator
            </h2>

            <p className="mt-4 leading-7 text-steel">
              RoarInsight is a technical identity and evolving ecosystem focused on building
              real-world systems across software engineering, artificial intelligence,
              cybersecurity, robotics, and education technology.
            </p>

            <p className="mt-4 leading-7 text-steel">
              This platform is intentionally structured as a living system — not a static portfolio.
              Everything here is designed to evolve into tools, learning paths, and intelligent
              engineering frameworks.
            </p>
          </Card>

          {/* ⚙️ Values */}
          <Card>
            <Badge tone="violet">Values</Badge>

            <ul className="mt-5 space-y-4">
              {values.map((value) => (
                <li
                  key={value}
                  className="rounded-md border border-steel/15 bg-navy/55 p-4 text-sm text-mist"
                >
                  {value}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* 🧠 Mission + Systems Layer */}
        <div className="mt-6 grid gap-6 lg:grid-cols-2">

          <Card>
            <Badge tone="cyan">Mission</Badge>

            <h3 className="mt-4 text-xl font-bold text-white">
              Build systems that turn learners into builders.
            </h3>

            <p className="mt-4 text-steel leading-7">
              The goal is to design intelligent learning and engineering systems where
              software, AI, cybersecurity, and robotics are taught as connected ecosystems —
              not isolated subjects.
            </p>
          </Card>

          <Card>
            <Badge tone="cyan">Engineering Principles</Badge>

            <ul className="mt-5 space-y-3 text-sm text-mist">
              {principles.map((p) => (
                <li key={p}>• {p}</li>
              ))}
            </ul>
          </Card>
        </div>

        {/* ⚙️ Systems Layer */}
        <div className="mt-6">
          <Card>
            <Badge>Systems I Build</Badge>

            <div className="mt-5 grid gap-4 md:grid-cols-2 text-sm text-steel">
              <div>
                <h4 className="text-white font-semibold">Academy System</h4>
                <p>Structured curriculum across computing, AI, cybersecurity, and engineering.</p>
              </div>

              <div>
                <h4 className="text-white font-semibold">Teaching System</h4>
                <p>Content-driven learning with articles, modules, and progression paths.</p>
              </div>

              <div>
                <h4 className="text-white font-semibold">AI Systems</h4>
                <p>Intelligent assistants, automation tools, and future learning copilots.</p>
              </div>

              <div>
                <h4 className="text-white font-semibold">Software Ecosystem</h4>
                <p>Full-stack applications, platforms, and developer tools.</p>
              </div>
            </div>
          </Card>
        </div>

        {/* 🚀 PROFESSIONAL PROFILE SECTION */}
        <div className="mt-6">
          <Card>
            <Badge tone="violet">Professional Profile</Badge>

            <div className="mt-5 grid gap-6 md:grid-cols-[140px_1fr] items-start">

              {/* 📸 Profile Image Slot */}
              <div className="flex justify-center md:justify-start">
                <div className="relative h-32 w-32 overflow-hidden rounded-xl border border-steel/20 bg-navy/60">
                  <Image
                    src="/profile.jpg" // put your image in /public/profile.jpg
                    alt="RoarInsight Profile"
                    fill
                    className="object-cover"
                    priority
                    sizes="128px"
                  />
                </div>
              </div>

              {/* 🧠 Content */}
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Software Engineer • AI Systems Builder • Technical Educator
                </h2>

                <p className="mt-3 text-steel leading-7">
                  I design and build scalable software systems across backend engineering,
                  artificial intelligence, cybersecurity, and educational technology.
                  My focus is on creating structured systems that translate complex ideas
                  into practical tools and learning experiences.
                </p>

                <p className="mt-4 text-steel leading-7">
                  My work bridges engineering and education — building platforms that not
                  only function as software products but also as learning ecosystems for
                  developers, students, and organizations.
                </p>

                {/* 🧭 Key Expertise */}
                <div className="mt-5 grid gap-2 text-sm text-mist">
                  <p>• Full-Stack Software Engineering (Frontend + Backend Systems)</p>
                  <p>• Artificial Intelligence & Machine Learning Systems</p>
                  <p>• Cybersecurity & Secure System Design</p>
                  <p>• Technical Education & Curriculum Architecture</p>
                </div>
              </div>
            </div>

            {/* ⚙️ Philosophy Strip */}
            <div className="mt-6 border-t border-steel/10 pt-5">
              <p className="text-sm text-steel leading-6">
                <span className="text-white font-semibold">Engineering Philosophy:</span>{" "}
                I build systems before features, structure before scale, and learning environments
                that evolve like software — not static content.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}