import { projects } from "@/content/projects/projects";

/*export function getFeaturedProjects() {
  return projects.slice(0, 3);
}*/

export function getProjects() {
  return projects;
}


export function getProject(slug: string) {
  return projects.find((project) => project.slug === slug);
}

export function getProjectsByCategory(category: string) {
  return projects.filter((project) => project.category === category);
}

export function getFeaturedProjects() {
  return projects.filter((project) => project.featured);
}


export function getCategories() {
  return Array.from(new Set(projects.map((project) => project.category))).map(
    (category) => ({
      name: category,
      slug: category.toLowerCase().replace("/", "-"),
      count: projects.filter((p) => p.category === category).length,
    })
  );
}