export type Project = {
  slug: string;

  title: string;

  category:
    | "AI"
    | "Cybersecurity"
    | "Education"
    | "Robotics"
    | "Web/API";

  status: "Concept" | "In Progress" | "Published";

  summary: string;

  problem: string;

  solution: string;

  architecture: string;

  screenshots: string[];

  stack: string[];

  github?: string;

  demo?: string;

  lessonsLearned: string[];

  futureWork: string[];

  featured?: boolean;

  coverImage: string;
  gallery: string[];
  tags: string[];
  role: string;
  duration: string;
  year: number;
  client?: string;
  features: string[];
  challenges: string[];
  results: string[];
  references?: string[];

};
export const projects: Project[] = [
  {
    slug: "ai-study-companion",
    title: "AI Study Companion",
    category: "AI",
    status: "Concept",

    summary:
      "A guided learning assistant that explains technical topics, generates practice questions, and supports personalized student revision.",

    problem:
      "Students often struggle to understand complex technical concepts and lack personalized study guidance tailored to their learning pace.",

    solution:
      "Develop an AI-powered study companion capable of simplifying concepts, generating quizzes, providing revision plans, and answering learning-related questions.",

    architecture:
      "Next.js frontend integrated with OpenAI API, MDX content, and a modular backend for prompt orchestration.",

    coverImage: "/images/projects/ai-study-companion/cover.png",

    screenshots: [
      "/images/projects/ai-study-companion/home.png",
      "/images/projects/ai-study-companion/chat.png",
    ],

    gallery: [
      "/images/projects/ai-study-companion/home.png",
      "/images/projects/ai-study-companion/chat.png",
      "/images/projects/ai-study-companion/quiz.png",
    ],

    stack: ["Next.js", "OpenAI API", "MDX"],

    tags: [
      "Artificial Intelligence",
      "Education",
      "LLM",
      "EdTech",
      "Next.js",
    ],

    role: "Full Stack Developer & AI Engineer",

    duration: "6 Weeks",

    year: 2026,

    client: "Personal Project",

    github: "",

    demo: "",

    features: [
      "AI tutoring",
      "Quiz generation",
      "Revision planner",
      "Concept explanation",
      "Practice questions",
    ],

    challenges: [
      "Prompt optimization",
      "Reducing AI hallucinations",
      "Maintaining educational accuracy",
    ],

    results: [
      "Created a scalable educational AI architecture.",
      "Established reusable prompt templates.",
      "Prepared foundation for adaptive learning.",
    ],

    lessonsLearned: [
      "Prompt engineering is essential.",
      "Content quality matters as much as AI quality.",
      "Students benefit from structured explanations.",
    ],

    futureWork: [
      "Authentication",
      "Progress tracking",
      "Voice tutor",
      "Adaptive learning",
      "Offline mode",
    ],

    references: [
      "OpenAI API Documentation",
      "Next.js Documentation",
      "MDX Documentation",
    ],

    featured: true,
  },

  {
    slug: "secure-api-starter",
    title: "Secure API Starter",
    category: "Web/API",
    status: "In Progress",

    summary:
      "A reusable backend architecture demonstrating secure authentication, validation, structured logging, and production-ready API development.",

    problem:
      "Developers repeatedly rebuild authentication and backend infrastructure from scratch.",

    solution:
      "Create a reusable API starter template following modern backend best practices.",

    architecture:
      "Layered REST architecture with authentication middleware, PostgreSQL, logging, validation, and modular services.",

    coverImage: "/images/projects/secure-api-starter/cover.png",

    screenshots: [
      "/images/projects/secure-api-starter/swagger.png",
      "/images/projects/secure-api-starter/database.png",
    ],

    gallery: [
      "/images/projects/secure-api-starter/swagger.png",
      "/images/projects/secure-api-starter/database.png",
      "/images/projects/secure-api-starter/logs.png",
    ],

    stack: ["TypeScript", "REST", "PostgreSQL"],

    tags: [
      "Backend",
      "REST API",
      "Authentication",
      "Security",
      "TypeScript",
    ],

    role: "Backend Developer",

    duration: "8 Weeks",

    year: 2026,

    client: "Open Source",

    github: "",

    demo: "",

    features: [
      "JWT Authentication",
      "Input Validation",
      "Structured Logging",
      "Database Integration",
      "Production-ready Architecture",
    ],

    challenges: [
      "Designing reusable middleware",
      "Keeping architecture modular",
      "Ensuring scalability",
    ],

    results: [
      "Reusable API foundation.",
      "Reduced setup time for future projects.",
      "Improved backend consistency.",
    ],

    lessonsLearned: [
      "Architecture matters early.",
      "Validation should never be optional.",
      "Logging simplifies debugging.",
    ],

    futureWork: [
      "RBAC",
      "Docker",
      "Swagger",
      "Redis caching",
      "CI/CD",
    ],

    references: [
      "OWASP API Security",
      "PostgreSQL Documentation",
      "TypeScript Handbook",
    ],

    featured: true,
  },

  {
    slug: "cybersecurity-lab-notes",
    title: "Cybersecurity Lab Notes",
    category: "Cybersecurity",
    status: "Published",

    summary:
      "A teaching-focused knowledge base covering networking, threat modeling, secure system design, and defensive cybersecurity.",

    problem:
      "Many cybersecurity resources are difficult for beginners to understand and lack structured learning paths.",

    solution:
      "Develop practical, beginner-friendly cybersecurity notes supported by real-world examples.",

    architecture:
      "Static MDX documentation organized into modules with diagrams and code examples.",

    coverImage: "/images/projects/cybersecurity-lab-notes/cover.png",

    screenshots: [
      "/images/projects/cybersecurity-lab-notes/networking.png",
      "/images/projects/cybersecurity-lab-notes/threat-model.png",
    ],

    gallery: [
      "/images/projects/cybersecurity-lab-notes/networking.png",
      "/images/projects/cybersecurity-lab-notes/threat-model.png",
      "/images/projects/cybersecurity-lab-notes/defense.png",
    ],

    stack: ["MDX", "Security", "Teaching"],

    tags: [
      "Cybersecurity",
      "Networking",
      "Threat Modeling",
      "Education",
    ],

    role: "Content Creator & Instructor",

    duration: "Ongoing",

    year: 2026,

    client: "Educational",

    github: "",

    demo: "",

    features: [
      "Networking lessons",
      "Threat modeling",
      "Security diagrams",
      "Defensive practices",
    ],

    challenges: [
      "Simplifying advanced topics",
      "Maintaining technical accuracy",
    ],

    results: [
      "Created structured learning resources.",
      "Improved accessibility for beginners.",
    ],

    lessonsLearned: [
      "Visual aids improve retention.",
      "Real-world examples increase engagement.",
      "Consistency in documentation matters.",
    ],

    futureWork: [
      "Interactive labs",
      "Capture The Flag challenges",
      "Certification preparation",
      "Video lessons",
    ],

    references: [
      "OWASP",
      "NIST Cybersecurity Framework",
      "Cisco Networking Academy",
    ],

    featured: false,
  },

  {
    slug: "robotics-control-prototype",
    title: "Robotics Control Prototype",
    category: "Robotics",
    status: "Concept",

    summary:
      "A robotics learning platform focused on sensors, automation, embedded systems, and control logic.",

    problem:
      "Students struggle to bridge programming knowledge with real hardware implementation.",

    solution:
      "Develop robotics prototypes integrating sensors, actuators, and embedded software.",

    architecture:
      "Python applications communicating with Arduino microcontrollers for sensor processing and automation.",

    coverImage: "/images/projects/robotics-control-prototype/cover.png",

    screenshots: [
      "/images/projects/robotics-control-prototype/robot.png",
      "/images/projects/robotics-control-prototype/sensors.png",
    ],

    gallery: [
      "/images/projects/robotics-control-prototype/robot.png",
      "/images/projects/robotics-control-prototype/sensors.png",
      "/images/projects/robotics-control-prototype/control-system.png",
    ],

    stack: ["Python", "Arduino", "Robotics"],

    tags: [
      "Robotics",
      "Automation",
      "Embedded Systems",
      "Arduino",
    ],

    role: "Robotics Developer",

    duration: "10 Weeks",

    year: 2026,

    client: "Educational Project",

    github: "",

    demo: "",

    features: [
      "Sensor integration",
      "Motor control",
      "Automation workflows",
      "Python control logic",
    ],

    challenges: [
      "Hardware debugging",
      "Sensor calibration",
      "Power management",
    ],

    results: [
      "Developed modular robotics architecture.",
      "Improved understanding of embedded systems.",
    ],

    lessonsLearned: [
      "Testing hardware is iterative.",
      "Reliable sensors require calibration.",
      "Simple algorithms are easier to maintain.",
    ],

    futureWork: [
      "Computer vision",
      "ROS integration",
      "IoT monitoring",
      "Autonomous navigation",
      "Machine learning",
    ],

    references: [
      "Arduino Documentation",
      "Python Documentation",
      "ROS Documentation",
    ],

    featured: false,
  },
];