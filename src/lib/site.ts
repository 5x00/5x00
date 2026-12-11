/**
 * Canonical site origin (plan §7: the 5x00.art apex). Override per
 * environment with NEXT_PUBLIC_SITE_URL, e.g. for a preview domain.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://5x00.art"
).replace(/\/$/, "");

export const SITE_NAME = "5x00";
export const PERSON_NAME = "Subin Krishna";

/** JSON-LD for a <script type="application/ld+json">, with "<" escaped (XSS). */
export function jsonLd(data: Record<string, unknown>) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
