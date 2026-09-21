import { CTASection } from "@/components/sections/CTASection";
import { FeaturedProjects } from "@/components/sections/FeaturedProjects";
import { FocusAreas } from "@/components/sections/FocusAreas";
import { Hero } from "@/components/sections/Hero";
import { MissionBand } from "@/components/sections/MissionBand";

export default function HomePage() {
  return (
    <>
      <Hero />
      <FocusAreas />
      <FeaturedProjects />
      <MissionBand />
      <CTASection />
    </>
  );
}
