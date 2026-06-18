import { projects } from "@/content/projects/projects";

export function getFeaturedProjects() {
  return projects.slice(0, 3);
}

export function getProjects() {
  return projects;
}
