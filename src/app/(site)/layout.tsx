import { SmoothScroll } from "@/components/providers/SmoothScroll";

// Public site. Lenis lives here, not in the root layout, so /studio keeps
// its own native scrolling.
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return <SmoothScroll>{children}</SmoothScroll>;
}
