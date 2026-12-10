/** Dev-only: shows the active breakpoint (base / md / lg). */
export function BreakpointBadge() {
  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 bg-ink px-3 py-2 text-label text-board">
      <span className="md:hidden">( base · 1 col )</span>
      <span className="hidden md:inline lg:hidden">( md · 2 cols )</span>
      <span className="hidden lg:inline">( lg · 3 cols )</span>
    </div>
  );
}
