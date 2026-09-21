export type Article = {
  slug: string;
  title: string;
  summary: string;
  category: string;
  date: string;
  readTime: string;
};

export const articles: Article[] = [
  {
    slug: "intro-to-practical-ai",
    title: "Intro to Practical AI",
    summary:
      "A clear starting point for understanding how AI moves from theory into useful products, tools, and workflows.",
    category: "AI",
    date: "2026-06-18",
    readTime: "4 min read",
  },
  {
    slug: "cybersecurity-basics",
    title: "Cybersecurity Basics for Builders",
    summary:
      "Core security habits every developer should understand before shipping software to real users.",
    category: "Cybersecurity",
    date: "2026-06-18",
    readTime: "5 min read",
  },
];
