"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LandingPage } from "@/components/landing-page";

const configuratorEntryKey = "ri_configurator_entry";

export default function ConfiguratorPage() {
  const router = useRouter();
  const [hasEntry, setHasEntry] = useState(false);

  useEffect(() => {
    let enteredFromHero = false;
    try {
      const enteredAt = Number(sessionStorage.getItem(configuratorEntryKey));
      enteredFromHero = Number.isFinite(enteredAt) && Date.now() - enteredAt < 60_000;
      sessionStorage.removeItem(configuratorEntryKey);
    } catch {
      enteredFromHero = false;
    }

    if (enteredFromHero) setHasEntry(true);
    else router.replace("/");
  }, [router]);

  if (!hasEntry) return null;
  return <LandingPage configuratorOnly />;
}
