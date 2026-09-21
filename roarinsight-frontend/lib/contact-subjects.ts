import {
  Code,
  Brain,
  Shield,
  GitBranch,
  Cpu,
  GraduationCap,
  Users,
  Mic,
  PenTool,
  MessageSquare,
  HelpCircle,
} from "lucide-react";

export const SUBJECTS = {
  software_development: {
    label: "Software Development",
    value: "Software Development",
    description:
      "Custom web, mobile, and backend systems.",
    useCases: ["Build apps", "Fix code", "APIs", "UI systems"],
  },

  ai_ml: {
    label: "AI & ML",
    value: "AI & ML",
    description: "Machine learning systems and automation.",
    useCases: ["Chatbots", "ML models"],
  },

  cybersecurity: {
    label: "Cybersecurity",
    value: "Cybersecurity",
    description: "Security audits and penetration testing.",
    useCases: ["Security review", "Pen testing"],
  },

  // keep the rest...
};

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
};