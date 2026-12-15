import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://apps.roarinsightcorp.com"),
  title: {
    default: "RoarInsight Apps | Try the work, not just the words",
    template: "%s | RoarInsight Apps",
  },
  description:
    "Explore interactive demonstrations of RoarInsightCorp software, AI, automation, data, security, digital platforms and technology education.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "RoarInsight Apps",
    description: "Explore practical technology through interactive demonstrations.",
    url: "https://apps.roarinsightcorp.com/",
    siteName: "RoarInsightCorp",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
