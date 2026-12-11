import type { Metadata } from "next";
import Script from "next/script";
import { SiteChatbot } from "@/components/site-chatbot";
import { SiteBrandBar } from "@/components/site-brand-bar";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://roarinsightcorp.com"),
  title: {
    default: "RoarInsightCorp | Practical Technology, AI & Automation",
    template: "%s",
  },
  description:
    "RoarInsightCorp builds practical software, AI, automation and digital platforms, and teaches technology through Future Tech Academy. Build the future. Don't just use it.",
  applicationName: "RoarInsightCorp",
  keywords: [
    "custom software development",
    "web and digital platform development",
    "artificial intelligence and machine learning",
    "business workflow automation",
    "cybersecurity",
    "data science and business intelligence",
    "IT consulting",
    "technology education",
    "robotics and STEM education",
    "RoarInsightCorp",
    "Future Tech Academy",
  ],
  icons: {
    icon: [
      { url: "/images/logo.png", type: "image/png", sizes: "150x150" },
      { url: "/images/logo1.png", type: "image/png" },
    ],
    shortcut: "/images/logo.png",
    apple: "/images/logo.png",
  },
  openGraph: {
    type: "website",
    siteName: "RoarInsightCorp",
    title: "RoarInsightCorp | Build the Future",
    description:
      "Practical software, AI, automation and technology education designed around real problems.",
    images: [
      {
        url: "/images/logo.png",
        width: 150,
        height: 150,
        alt: "RoarInsightCorp lion and technology logo",
      },
    ],
  },
  twitter: {
    card: "summary",
    title: "RoarInsightCorp | Build the Future",
    description:
      "Practical software, AI, automation and technology education designed around real problems.",
    images: ["/images/logo.png"],
  },
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "RoarInsightCorp",
  foundingDate: "March 2024", 
  address: {
    "@type": "PostalAddress",
    addressLocality: "Ikeja",
    addressRegion: "Lagos",
    addressCountry: "Nigeria"
  },
  founder: {
    "@type": "Person",
    name: "Daniel Irorunoluwa Akinyemi"
  },
  url: "https://roarinsightcorp.com/",
  logo: {
    "@type": "ImageObject",
    url: "https://roarinsightcorp.com/images/logo.png",
    width: 150,
    height: 150,
  },
  description:
    "RoarInsightCorp builds practical software, AI, automation and digital platforms, and empowers people through technology education.",
  knowsAbout: [
    "Custom software development",
    "Website and digital platform development",
    "Artificial intelligence and machine learning",
    "Business workflow automation",
    "Cybersecurity",
    "Data science and business intelligence",
    "IT consulting and systems integration",
    "Programming, robotics and technology education",
  ],
  sameAs: [
    "https://www.linkedin.com/in/daniel-akinyemi-51551531b/",
    "https://www.instagram.com/roarinsight",
    "https://www.facebook.com/profile.php?id=61575060407792",
    "https://www.tiktok.com/@roarnml",
    "https://www.youtube.com/channel/UCuGXLYQx9YOqlFG8rTEnBmg",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Script id="clarity-tracking" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i+"?ref=bwt";
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "zqt1sij4te");`}
        </Script>
        <SiteBrandBar />
        {children}
        <SiteChatbot />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
