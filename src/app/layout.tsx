import type { Metadata } from "next";
import { Manrope, Urbanist } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { PERSON_NAME, SITE_NAME, SITE_URL } from "@/lib/site";

// Fonts (revised 2026-12-10): Urbanist for titles, Manrope for other text.
// next/font self-hosts both; no requests go to Google at runtime.
const urbanist = Urbanist({
  variable: "--font-urbanist",
  subsets: ["latin"],
});

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

const DESCRIPTION = `${PERSON_NAME}: creative direction & production.`;

/** Defaults; pages override from Sanity (home: Site settings SEO). */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s — ${SITE_NAME}` },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "en_IN",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${urbanist.variable} ${manrope.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
