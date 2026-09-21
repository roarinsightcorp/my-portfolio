import { articles } from "@/content/teaching/articles";

export function getArticles() {
  return articles;
}

export function getArticleBySlug(slug: string) {
  return articles.find((article) => article.slug === slug);
}

/**
 * 🧠 ROARINSIGHT FUTURE TECH ACADEMY STRUCTURE
 * This defines the institutional hierarchy of the academy.
 * (Schools → Subjects → Curriculum mapping layer)
 */

export const ACADEMY = {
  computing: {
    title: "School of Computing",
    description:
      "Foundational and applied computing skills for building software systems.",
    subjects: ["digital_literacy", "coding", "web_development"],
  },

  ai: {
    title: "School of Artificial Intelligence",
    description:
      "Machine intelligence, automation, and future technologies.",
    subjects: ["ai_emerging_tech", "innovation_entrepreneurship"],
  },

  cyber: {
    title: "School of Cyber & Digital Safety",
    description:
      "Security-first thinking for the modern digital world.",
    subjects: ["cybersecurity"],
  },

  creative_engineering: {
    title: "School of Creative Technology & Engineering",
    description:
      "Where engineering meets creativity and real-world building.",
    subjects: ["robotics", "digital_design", "capstone_lab"],
  },
};