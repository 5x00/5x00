import { Analytics } from "@vercel/analytics/next";
import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { NavHistory } from "@/lib/nav-history";

// Public site. Lenis lives here, not in the root layout, so /studio keeps
// its own native scrolling.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <SmoothScroll>
      <NavHistory />
      {children}
      {/* Open decision (plan §6): Vercel Analytics on. No cookies; it only
          reports on Vercel deployments. */}
      <Analytics />
    </SmoothScroll>
  );
}
