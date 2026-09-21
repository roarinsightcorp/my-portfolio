import {
  Brain,
  Code,
  Cpu,
  GitBranch,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  Mic,
  PenTool,
  Shield,
  Users,
} from "lucide-react";

export const SUBJECTS = {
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
    useCases: [
      "Code tutoring",
      "Career coaching",
      "Skill leveling",
    ],
  },

  speaking: {
    label: "Workshop / Speaking Engagement",
    value: "Workshop / Speaking Engagement",
    description:
      "Technical talks, workshops, training sessions, and event presentations.",
    useCases: [
      "Conferences",
      "Company training",
      "Tech workshops",
    ],
  },

  technical_writing: {
    label: "Technical Writing",
    value: "Technical Writing",
    description:
      "Documentation, blogs, whitepapers, and technical content creation.",
    useCases: [
      "API docs",
      "Blog content",
      "Technical guides",
    ],
  },

  consultation: {
    label: "Consultation",
    value: "Consultation",
    description:
      "Professional advisory sessions on architecture, product design, or technical strategy.",
    useCases: [
      "System design review",
      "Tech strategy",
      "Startup guidance",
    ],
  },

  other: {
    label: "Other",
    value: "Other",
    description:
      "Anything not listed above. Open-ended technical or creative collaboration.",
    useCases: [
      "Custom requests",
      "Mixed projects",
    ],
  },
} as const;

export type SubjectKey = keyof typeof SUBJECTS;

export const ICON_MAP = {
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
} satisfies Record<SubjectKey, any>;


export const contactTypes = (
  Object.entries(SUBJECTS) as [
    SubjectKey,
    (typeof SUBJECTS)[SubjectKey]
  ][]
).map(([key, subject]) => {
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