import { ScrollCheck } from "./scroll-check";

// Temporary Phase 1.1 test page: proves Lenis + ScrollTrigger share the GSAP
// ticker. Replaced by the grid test page in Phase 1.2.
export default function Home() {
  return (
    <main className="flex-1">
      <ScrollCheck />
      {Array.from({ length: 5 }, (_, i) => (
        <section
          key={i}
          className="flex h-screen items-center justify-center border-b border-current/10 text-sm"
        >
          ( Section {String(i + 1).padStart(2, "0")} )
        </section>
      ))}
    </main>
  );
}
