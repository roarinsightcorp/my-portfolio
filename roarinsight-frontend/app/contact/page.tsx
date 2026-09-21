/*import { Mail, MessageSquare, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";

const contactTypes = [
  { title: "Collaboration", text: "Build, research, or explore technical ideas together.", icon: Users },
  { title: "Client Work", text: "Discuss software, AI, automation, or web/API projects.", icon: MessageSquare },
  { title: "Teaching", text: "Invite RoarInsight for tutoring, technical writing, speaking, or workshops.", icon: Mail },
];

export const metadata = {
  title: "Contact",
};

export default function ContactPage() {
  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Contact"
          title="Make it easy for the right people to reach you."
          description="Use this page for collaboration, client work, speaking, teaching, technical partnerships, and open-source conversations."
        />
        <div className="grid gap-5 md:grid-cols-3">
          {contactTypes.map(({ title, text, icon: Icon }) => (
            <Card key={title}>
              <span className="flex h-11 w-11 items-center justify-center rounded-md bg-cyan/10 text-cyan">
                <Icon aria-hidden className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-xl font-bold text-white">{title}</h2>
              <p className="mt-3 text-sm leading-6 text-steel">{text}</p>
            </Card>
          ))}
        </div>
        <div className="surface mt-8 rounded-lg p-6 md:p-8">
          <h2 className="text-2xl font-bold text-white">Contact details</h2>
          <p className="mt-3 text-steel">
            Add your email, GitHub, LinkedIn, portfolio links, or a contact form integration here when
            you are ready.
          </p>
        </div>
      </div>
    </section>
  );
}
*/

/*"use client";

import Image from "next/image";
import {
  Code,
  Brain,
  Shield,
  BookOpen,
  GitBranch,
  Cpu,
  GraduationCap,
  Users,
  Mic,
  PenTool,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
//import { SUBJECTS, ICON_MAP } from "@/lib/contact-subjects";
type SubjectKey = keyof typeof SUBJECTS;
const SUBJECTS = {
  software_development: {
    label: "Software Development",
    value: "Software Development",
    description:
      "Custom web, mobile, and backend systems. Includes APIs, full-stack apps, system design, and scalable architectures.",
    useCases: [
      "Build a website or SaaS",
      "Fix or improve existing codebase",
      "Backend/API development",
      "Frontend UI systems",
    ],
  },

  ai_ml: {
    label: "Artificial Intelligence & Machine Learning",
    value: "Artificial Intelligence & Machine Learning",
    description:
      "AI systems, machine learning models, automation pipelines, and intelligent data-driven solutions.",
    useCases: [
      "Build AI tools or chatbots",
      "Train ML models",
      "Data prediction systems",
      "LLM integrations",
    ],
  },

  cybersecurity: {
    label: "Cybersecurity",
    value: "Cybersecurity",
    description:
      "Security audits, penetration testing, threat modeling, and system hardening.",
    useCases: [
      "Security review of applications",
      "Penetration testing",
      "Data protection strategies",
    ],
  },

  research_collaboration: {
    label: "Research Collaboration",
    value: "Research Collaboration",
    description:
      "Joint technical research in emerging technologies, academic projects, and experimental systems.",
    useCases: [
      "Research papers",
      "Experimental prototypes",
      "Innovation studies",
    ],
  },

  open_source: {
    label: "Open Source Project",
    value: "Open Source Project",
    description:
      "Contribution, development, or scaling of open-source software projects.",
    useCases: [
      "GitHub project development",
      "Community tools",
      "Library creation",
    ],
  },

  robotics: {
    label: "Robotics & Automation",
    value: "Robotics & Automation",
    description:
      "Embedded systems, robotics control, automation pipelines, and IoT integrations.",
    useCases: [
      "Robot control systems",
      "IoT automation",
      "Hardware-software integration",
    ],
  },

  academy: {
    label: "Future Tech Academy",
    value: "Future Tech Academy",
    description:
      "Structured learning programs in software, AI, cybersecurity, and modern tech stacks.",
    useCases: [
      "Mentorship programs",
      "Bootcamps",
      "Tech curriculum design",
    ],
  },

  mentorship: {
    label: "Tutoring & Mentorship",
    value: "Tutoring & Mentorship",
    description:
      "1-on-1 or group guidance in programming, career growth, and technical mastery.",
    useCases: ["Code tutoring", "Career coaching", "Skill leveling"],
  },

  speaking: {
    label: "Workshop / Speaking Engagement",
    value: "Workshop / Speaking Engagement",
    description:
      "Technical talks, workshops, training sessions, and event presentations.",
    useCases: ["Conferences", "Company training", "Tech workshops"],
  },

  technical_writing: {
    label: "Technical Writing",
    value: "Technical Writing",
    description:
      "Documentation, blogs, whitepapers, and technical content creation.",
    useCases: ["API docs", "Blog content", "Technical guides"],
  },

  consultation: {
    label: "Consultation",
    value: "Consultation",
    description:
      "Professional advisory sessions on architecture, product design, or technical strategy.",
    useCases: ["System design review", "Tech strategy", "Startup guidance"],
  },

  other: {
    label: "Other",
    value: "Other",
    description:
      "Anything not listed above. Open-ended technical or creative collaboration.",
    useCases: ["Custom requests", "Mixed projects"],
  },
};
const ICON_MAP = {
  software_development: Code,
  ai_ml: Brain,
  cybersecurity: Shield,
  research_collaboration: GitBranch,
  open_source: GitBranch,
  robotics: Cpu,
  academy: GraduationCap,
  mentorship: Users,
  speaking: Mic,
  technical_writing: PenTool,
  consultation: MessageSquare,
  other: HelpCircle,
};

const contactTypes = (Object.entries(SUBJECTS) as [
  SubjectKey,
  (typeof SUBJECTS)[SubjectKey]
][]).map(([key, subject]) => {
  const Icon = ICON_MAP[key] ?? HelpCircle;

  return {
    title: subject.label,
    text: subject.description,
    useCases: subject.useCases,
    icon: Icon,
    value: subject.value,
    key,
  };
});

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLoading(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      alert("Message sent successfully!");

      setForm({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      console.error(error);
      alert("Failed to send message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">
        <SectionHeader
          eyebrow="Let's Connect"
          title="Building technology, empowering people, and creating the future."
          description="Whether you have a project, research idea, speaking opportunity, or simply want to discuss technology, I'd love to hear from you."
        />

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {contactTypes.map(
            ({ title, text, icon: Icon, useCases }) => (
              <Card
                key={title}
                className="group relative overflow-hidden border border-steel/15 bg-panel/60 transition-all duration-300 hover:border-cyan/30 hover:bg-panel hover:-translate-y-1"
              >
                {/* Top Icon *}
                <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-cyan/10 text-cyan transition group-hover:bg-cyan/20">
                  <Icon className="h-6 w-6" />
                </div>

                {/* Title *}
                <h2 className="mt-6 text-xl font-bold text-white">
                  {title}
                </h2>

                {/* Description *}
                <p className="mt-3 text-sm leading-7 text-steel">
                  {text}
                </p>

                {/* Divider *}
                <div className="my-5 border-t border-steel/10" />

                {/* Example Requests *}
                <div>
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-cyan">
                    Typical Requests
                  </p>

                  <div className="space-y-2">
                    {useCases.slice(0, 3).map((u) => (
                      <div
                        key={u}
                        className="flex items-start gap-2 text-sm text-slate-400"
                      >
                        <span className="mt-1 text-cyan">•</span>
                        <span>{u}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer *}
                <div className="mt-6 border-t border-steel/10 pt-4">
                  <p className="text-xs text-steel">
                    Choose this category when your request aligns with the topics above.
                  </p>
                </div>
              </Card>
            )
          )}
        </div>

        <div className="surface rounded-lg p-6 md:p-8">

          {/* Header *}
          <div className="flex flex-col items-center text-center">
            <div className="relative h-32 w-32 overflow-hidden rounded-full border border-cyan/30 shadow-[0_0_25px_rgba(34,211,238,0.15)]">
              <Image
                src="/profile.jpg"
                alt="RoarInsight"
                fill
                priority
                className="object-cover"
              />
            </div>

            <h2 className="mt-5 text-2xl font-bold text-white">
              Irorunoluwa Akinyemi
            </h2>

            <p className="mt-2 text-cyan text-sm font-medium">
              Computer Scientist • Software Engineer • AI Systems Builder • Educator
            </p>
          </div>

          {/* Bio *}
          <div className="mt-6 text-steel leading-7">
            <p>
              I build intelligent software systems and learning ecosystems across
              artificial intelligence, cybersecurity, robotics, and modern software
              engineering. My focus is on transforming complex ideas into practical
              tools, educational frameworks, and scalable technology solutions.
            </p>

            <p className="mt-4">
              Whether you're looking for collaboration, consulting, mentorship,
              research partnerships, or innovative software solutions, I'm always
              interested in meaningful projects that create real-world impact.
            </p>
          </div>

          {/* Expertise *}
          <div className="mt-8">
            <h3 className="font-semibold text-white">
              Areas of Expertise
            </h3>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan">
                Software Engineering
              </span>

              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan">
                Artificial Intelligence
              </span>

              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan">
                Cybersecurity
              </span>

              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan">
                Robotics
              </span>

              <span className="rounded-full border border-cyan/20 bg-cyan/10 px-3 py-1 text-sm text-cyan">
                Technical Education
              </span>
            </div>
          </div>

          {/* Contact *}
          <div className="mt-10 space-y-6 text-steel">

            <div>
              <h3 className="font-semibold text-white">
                Email
              </h3>

              <a
                href="mailto:roarinsight.corp@gmail.com"
                className="text-cyan hover:underline"
              >
                roarinsight.corp@gmail.com
              </a>
            </div>

            <div>
              <h3 className="font-semibold text-white">
                GitHub
              </h3>

              <a
                href="https://github.com/roarnml"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan hover:underline"
              >
                github.com/roarnml
              </a>
            </div>

            <div>
              <h3 className="font-semibold text-white">
                LinkedIn
              </h3>

              <a
                href="https://www.linkedin.com/in/irorunoluwa-akinyemi-51551531b/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan hover:underline"
              >
                linkedin.com/in/irorunoluwa-akinyemi
              </a>
            </div>

            <div>
              <h3 className="font-semibold text-white">
                WhatsApp
              </h3>

              <a
                href="https://wa.me/2349075734956"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan hover:underline"
              >
                +234 907 573 4956
              </a>
            </div>

            <div>
              <h3 className="font-semibold text-white">
                Response Time
              </h3>

              <p>
                Typically within 24 hours.
              </p>
            </div>

          </div>

          {/* Philosophy *}
          <div className="mt-10 rounded-lg border border-steel/15 bg-panel/60 p-5">
            <h3 className="font-semibold text-white">
              Engineering Philosophy
            </h3>

            <p className="mt-3 text-sm leading-7 text-steel">
              I believe technology should empower people, education should produce
              builders, and systems should be designed for clarity, scalability,
              and meaningful impact.
            </p>
          </div>

          {/* Contact Form *}
          <div className="surface rounded-lg p-6 md:p-8">
            <h2 className="text-2xl font-bold text-white">
              Send a Message
            </h2>

            <form
              onSubmit={handleSubmit}
              className="mt-6 space-y-5"
            >
              <div>
                <label className="mb-2 block text-sm text-white">
                  Name
                </label>

                <input
                  type="text"
                  value={form.name}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      name: e.target.value,
                    })
                  }
                  placeholder="Your name"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Email
                </label>

                <input
                  type="email"
                  value={form.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      email: e.target.value,
                    })
                  }
                  placeholder="your@email.com"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Subject
                </label>

                <select
                  value={form.subject}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      subject: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
                >
                  <option value="">Select a subject</option>

                  {Object.values(SUBJECTS).map((subject) => (
                    <option key={subject.value} value={subject.value}>
                      {subject.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-white">
                  Message
                </label>

                <textarea
                  rows={6}
                  value={form.message}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      message: e.target.value,
                    })
                  }
                  placeholder="Tell me about your project or idea..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-3 text-white outline-none focus:border-cyan"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-cyan px-6 py-3 font-semibold text-black transition hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send Message"}
              </button>
            </form>
          </div>

        </div>*
      </div>
    </section>
  );
}*/


"use client";

//import Image from "next/image";
import { ProfileCard } from "@/components/contact/ProfileCard";
import { ContactForm } from "@/components/contact/ContactForm";
import { ContactTypes } from "@/components/contact/ContactTypes";
import { MeetingScheduler } from "@/components/contact/MeetingScheduler";
import {
  Code,
  Brain,
  Shield,
  BookOpen,
  GitBranch,
  Cpu,
  GraduationCap,
  Users,
  Mic,
  PenTool,
  MessageSquare,
  HelpCircle,
} from "lucide-react";
import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { SectionHeader } from "@/components/ui/SectionHeader";
//import { SUBJECTS, ICON_MAP } from "@/lib/contact-subjects";
type SubjectKey = keyof typeof SUBJECTS;
const SUBJECTS = {
  software_development: {
    label: "Software Development",
    value: "Software Development",
    description:
      "Custom web, mobile, and backend systems. Includes APIs, full-stack apps, system design, and scalable architectures.",
    useCases: [
      "Build a website or SaaS",
      "Fix or improve existing codebase",
      "Backend/API development",
      "Frontend UI systems",
    ],
  },

  ai_ml: {
    label: "Artificial Intelligence & Machine Learning",
    value: "Artificial Intelligence & Machine Learning",
    description:
      "AI systems, machine learning models, automation pipelines, and intelligent data-driven solutions.",
    useCases: [
      "Build AI tools or chatbots",
      "Train ML models",
      "Data prediction systems",
      "LLM integrations",
    ],
  },

  cybersecurity: {
    label: "Cybersecurity",
    value: "Cybersecurity",
    description:
      "Security audits, penetration testing, threat modeling, and system hardening.",
    useCases: [
      "Security review of applications",
      "Penetration testing",
      "Data protection strategies",
    ],
  },

  research_collaboration: {
    label: "Research Collaboration",
    value: "Research Collaboration",
    description:
      "Joint technical research in emerging technologies, academic projects, and experimental systems.",
    useCases: [
      "Research papers",
      "Experimental prototypes",
      "Innovation studies",
    ],
  },

  open_source: {
    label: "Open Source Project",
    value: "Open Source Project",
    description:
      "Contribution, development, or scaling of open-source software projects.",
    useCases: [
      "GitHub project development",
      "Community tools",
      "Library creation",
    ],
  },

  robotics: {
    label: "Robotics & Automation",
    value: "Robotics & Automation",
    description:
      "Embedded systems, robotics control, automation pipelines, and IoT integrations.",
    useCases: [
      "Robot control systems",
      "IoT automation",
      "Hardware-software integration",
    ],
  },

  academy: {
    label: "Future Tech Academy",
    value: "Future Tech Academy",
    description:
      "Structured learning programs in software, AI, cybersecurity, and modern tech stacks.",
    useCases: [
      "Mentorship programs",
      "Bootcamps",
      "Tech curriculum design",
    ],
  },

  mentorship: {
    label: "Tutoring & Mentorship",
    value: "Tutoring & Mentorship",
    description:
      "1-on-1 or group guidance in programming, career growth, and technical mastery.",
    useCases: ["Code tutoring", "Career coaching", "Skill leveling"],
  },

  speaking: {
    label: "Workshop / Speaking Engagement",
    value: "Workshop / Speaking Engagement",
    description:
      "Technical talks, workshops, training sessions, and event presentations.",
    useCases: ["Conferences", "Company training", "Tech workshops"],
  },

  technical_writing: {
    label: "Technical Writing",
    value: "Technical Writing",
    description:
      "Documentation, blogs, whitepapers, and technical content creation.",
    useCases: ["API docs", "Blog content", "Technical guides"],
  },

  consultation: {
    label: "Consultation",
    value: "Consultation",
    description:
      "Professional advisory sessions on architecture, product design, or technical strategy.",
    useCases: ["System design review", "Tech strategy", "Startup guidance"],
  },

  other: {
    label: "Other",
    value: "Other",
    description:
      "Anything not listed above. Open-ended technical or creative collaboration.",
    useCases: ["Custom requests", "Mixed projects"],
  },
};
const ICON_MAP = {
  software_development: Code,
  ai_ml: Brain,
  cybersecurity: Shield,
  research_collaboration: GitBranch,
  open_source: GitBranch,
  robotics: Cpu,
  academy: GraduationCap,
  mentorship: Users,
  speaking: Mic,
  technical_writing: PenTool,
  consultation: MessageSquare,
  other: HelpCircle,
};

const contactTypes = (Object.entries(SUBJECTS) as [
  SubjectKey,
  (typeof SUBJECTS)[SubjectKey]
][]).map(([key, subject]) => {
  const Icon = ICON_MAP[key] ?? HelpCircle;

  return {
    title: subject.label,
    text: subject.description,
    useCases: subject.useCases,
    icon: Icon,
    value: subject.value,
    key,
  };
});

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });

  const [loading, setLoading] = useState(false);

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setLoading(true);

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error);
      }

      alert("Message sent successfully!");

      setForm({
        name: "",
        email: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      console.error(error);
      alert("Failed to send message.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="px-5 py-20 md:px-8">
      <div className="mx-auto max-w-7xl">

        <SectionHeader
          eyebrow="Contact"
          title="Let's Build Something Meaningful"
          description="Consulting, research, mentorship, software engineering and intelligent systems."
        />

        <div className="grid gap-8 lg:grid-cols-2">
          <ProfileCard />
          <ContactForm />
        </div>

        <ContactTypes />

        <MeetingScheduler />

      </div>
    </section>
  );
}