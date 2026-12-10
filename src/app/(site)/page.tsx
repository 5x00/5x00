import { BoardGrid } from "@/components/board/BoardGrid";
import { ThemeToggle } from "./_dev/theme-toggle";
import { BreakpointBadge } from "./_dev/breakpoint-badge";
import { RawData } from "./_dev/raw-data";

// Temporary Phase 1.2 test page: the (invisible) board at every breakpoint,
// in both themes, plus the raw Sanity data (Phase 1.3). Phase 2.1 replaces
// it with the real lander + about.

function Tile({ className = "" }: { className?: string }) {
  return <div className={`aspect-square w-3/5 bg-ink/15 ${className}`} />;
}

export default function Home() {
  return (
    <main className="flex-1">
      <BoardGrid
        aria-label="Board test, light"
        fill
        rows={{ base: 6, md: 5, lg: 4 }}
        slots={{
          A1: <Tile className="ml-auto" />,
          C1: {
            content: "Instagram [→]\nLinkedIn [→]\nhello@5x00.art [→]",
            className: "whitespace-pre-line",
          },
          B2: <Tile />,
          C2: "( Creative direction & production )",
          A3: "Int.  #",
          C3: <Tile className="ml-auto" />,
          A4: "Light board · fills the screen",
          C4: { content: "01–09.", className: "text-right" },
        }}
      >
        <h1 className="col-span-12 row-start-3 row-end-5 self-center px-(--board-gutter) font-display text-hero-sm lg:col-start-2 lg:col-end-11 lg:text-hero">
          Hello I&apos;m
          <br />
          Subin Krishna
        </h1>
      </BoardGrid>

      <div data-theme="dark">
        <BoardGrid
          as="div"
          aria-label="Board test, dark"
          rows={{ base: 4, md: 3, lg: 3 }}
          slots={{
            B0: "( 09 )",
            A1: "Selected Works",
            C1: { content: "03 / 09", className: "text-right" },
            B2: "Dark board",
            A3: "Label 11–13px",
            C3: { content: "[←] [→]", className: "text-right" },
          }}
        >
          <p className="col-span-12 row-start-3 self-end px-(--board-gutter) font-display text-list uppercase">
            All works list
          </p>
        </BoardGrid>
      </div>

      <RawData />

      <ThemeToggle />
      <BreakpointBadge />
    </main>
  );
}
