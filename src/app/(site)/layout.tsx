import { SmoothScroll } from "@/components/providers/SmoothScroll";
import { NavHistory } from "@/lib/nav-history";

// Public site. Lenis lives here, not in the root layout, so /studio keeps
// its own native scrolling.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <SmoothScroll>
      <NavHistory />
      {children}
    </SmoothScroll>
  );
}
