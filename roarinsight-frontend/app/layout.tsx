import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "RoarInsightCorp — Build the Future",
  description:
    "Practical software, AI and automation — built around real problems. Configure a solution with RoarInsightCorp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
