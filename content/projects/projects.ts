export type Project = {
  title: string;
  category: "AI" | "Cybersecurity" | "Web/API" | "Robotics" | "Automation" | "Education";
  summary: string;
  status: "Concept" | "In Progress" | "Published";
  stack: string[];
};

export const projects: Project[] = [
  {
    title: "AI Study Companion",
    category: "AI",
    summary:
      "A guided learning assistant concept for explaining technical topics, generating practice prompts, and supporting student revision.",
    status: "Concept",
    stack: ["Next.js", "OpenAI API", "MDX"],
  },
  {
    title: "Secure API Starter",
    category: "Web/API",
    summary:
      "A reusable backend pattern for authentication, structured logging, validation, and deployment-ready API design.",
    status: "In Progress",
    stack: ["TypeScript", "REST", "PostgreSQL"],
  },
  {
    title: "Cybersecurity Lab Notes",
    category: "Cybersecurity",
    summary:
      "A teaching-focused collection of security explanations covering networking, threat modeling, and defensive practices.",
    status: "Published",
    stack: ["MDX", "Security", "Teaching"],
  },
  {
    title: "Robotics Control Prototype",
    category: "Robotics",
    summary:
      "A robotics learning project focused on sensors, control logic, and practical automation workflows.",
    status: "Concept",
    stack: ["Python", "Arduino", "Robotics"],
  },
];
