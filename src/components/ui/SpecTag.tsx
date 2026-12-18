import type { ClientRole } from "@/sanity/lib/types";

/** Spec ads (uncommissioned) get the tag; set by "Client, agency or spec". */
export const isSpec = (role?: ClientRole | null) => role === "spec";

/**
 * `[ Spec Ad ]`, at label size whatever the text around it. Used after the
 * title in All Works and on the work page, and under the title in Selected
 * Works. Secondary text, so ink-muted (5.1).
 *
 * `capAlign`: inline after larger text, with the tops of the capitals
 * level. The wrapper (at the surrounding text's size) raises the baseline
 * by that text's cap height; the tag then drops by its own cap height.
 * Both wrappers have no line height, so the title's line box never grows.
 */
export function SpecTag({
  className = "",
  capAlign = false,
}: {
  className?: string;
  capAlign?: boolean;
}) {
  const tag = (
    <span
      className={`font-sans text-label font-medium whitespace-nowrap text-ink-muted ${capAlign ? "align-[-1cap] leading-[0]" : className}`}
    >
      [ Spec Ad ]
    </span>
  );
  if (!capAlign) return tag;
  return (
    <span className={`align-[1cap] leading-[0] ${className}`}>{tag}</span>
  );
}
