import type { CSSProperties, ReactNode } from "react";

/**
 * The board (plan §2.1): visible hairline grid + named cell slots + a
 * 12-column overlay for content that spans columns.
 *
 * Slots are named like the reference's labels: column letter + row number.
 *   A0 / B0 / C0  label row (rendered after the column letter)
 *   A1 … C8       content rows, top to bottom
 *
 * Layout by breakpoint:
 *   lg (≥1024)  3 visible columns, 30 / 37 / 33. Slots sit in their own cell.
 *   md (≥768)   2 visible columns. Content slots flow in reading order.
 *   base        1 column (labels on a 2-col sub-grid). Slots flow.
 * `rows` sets how many content rows the board has at each size; pass a
 * `{ content, className }` slot to override placement below lg.
 *
 * Hairlines are separate elements tagged `data-board-line="h" | "v"` so the
 * loader can draw them in (scale from 0 along their axis).
 */

type Col = "A" | "B" | "C";
type Row = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type SlotName = `${Col}${Row}`;
type SlotValue = ReactNode | { content: ReactNode; className?: string };
export type BoardSlots = Partial<Record<SlotName, SlotValue>>;

type Props = {
  slots?: BoardSlots;
  /** Content rows per breakpoint (default 4 everywhere). */
  rows?: { base?: number; md?: number; lg?: number };
  /** Column letters for the label row. */
  labels?: [string, string, string];
  showDot?: boolean;
  /** Content placed on the 12-column overlay, e.g. a spanning headline. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  as?: "section" | "div" | "header" | "footer";
  "aria-label"?: string;
};

// Literal class maps so Tailwind can see every class at build time.
const COL_START: Record<Col, string> = {
  A: "lg:col-start-1",
  B: "lg:col-start-2",
  C: "lg:col-start-3",
};
const ROW_START: Record<Exclude<Row, 0>, string> = {
  1: "lg:row-start-2",
  2: "lg:row-start-3",
  3: "lg:row-start-4",
  4: "lg:row-start-5",
  5: "lg:row-start-6",
  6: "lg:row-start-7",
  7: "lg:row-start-8",
  8: "lg:row-start-9",
};
// The last visible label cell gets extra right padding to clear the dot.
const LABEL_CELL: Record<Col, string> = {
  A: "flex",
  B: "flex max-lg:pr-[calc(var(--board-gutter)+1.5rem)]",
  C: "hidden lg:flex lg:pr-[calc(var(--board-gutter)+1.5rem)]",
};
const COLS: Col[] = ["A", "B", "C"];
const MAX_LINES = 16;

const ROWS_TEMPLATE =
  "grid-rows-[var(--board-label-h)_repeat(var(--rows),var(--board-row-h))] auto-rows-(--board-row-h)";

function unpack(value: SlotValue | undefined) {
  if (value && typeof value === "object" && "content" in value) {
    return value;
  }
  return { content: value, className: undefined };
}

export function BoardGrid({
  slots = {},
  rows,
  labels = ["A", "B", "C"],
  showDot = true,
  children,
  className = "",
  style,
  as: Tag = "section",
  "aria-label": ariaLabel,
}: Props) {
  const rowVars = {
    "--rows-base": rows?.base ?? 4,
    "--rows-md": rows?.md ?? rows?.base ?? 4,
    "--rows-lg": rows?.lg ?? rows?.md ?? rows?.base ?? 4,
    ...style,
  } as CSSProperties;

  const contentSlots = (Object.keys(slots) as SlotName[])
    .filter((name) => name[1] !== "0")
    // Reading order for the flowing layouts below lg: row first, then column.
    .sort((a, b) => Number(a[1]) - Number(b[1]) || a.localeCompare(b));

  return (
    <Tag
      aria-label={ariaLabel}
      style={rowVars}
      className={[
        "relative isolate grid overflow-hidden bg-board text-label text-ink",
        "transition-[background-color,color] duration-(--motion-theme) ease-expo-in-out",
        "[--rows:var(--rows-base)] md:[--rows:var(--rows-md)] lg:[--rows:var(--rows-lg)]",
        "grid-cols-1 md:grid-cols-2 lg:grid-cols-[30fr_37fr_33fr]",
        ROWS_TEMPLATE,
        className,
      ].join(" ")}
    >
      <BoardLines />

      {/* Label row: its own sub-grid so mobile keeps 2 label columns. */}
      <div className="col-span-full row-start-1 grid grid-cols-2 lg:grid-cols-[30fr_37fr_33fr]">
        {COLS.map((col, i) => {
          const extra = unpack(slots[`${col}0`]);
          return (
            <div
              key={col}
              className={`${LABEL_CELL[col]} items-start justify-between gap-2 p-(--board-gutter) ${extra.className ?? ""}`}
            >
              <span>{labels[i]}</span>
              {extra.content}
            </div>
          );
        })}
      </div>

      {showDot && (
        <span
          aria-hidden
          className="absolute top-(--board-gutter) right-(--board-gutter) z-10 size-2.5 rounded-full bg-ink"
        />
      )}

      {contentSlots.map((name) => {
        const col = name[0] as Col;
        const row = Number(name[1]) as Exclude<Row, 0>;
        const slot = unpack(slots[name]);
        return (
          <div
            key={name}
            data-slot={name}
            className={`relative min-w-0 p-(--board-gutter) ${COL_START[col]} ${ROW_START[row]} ${slot.className ?? ""}`}
          >
            {slot.content}
          </div>
        );
      })}

      {children && (
        <div
          className={`pointer-events-none absolute inset-0 z-20 grid grid-cols-12 ${ROWS_TEMPLATE} *:pointer-events-auto`}
        >
          {children}
        </div>
      )}
    </Tag>
  );
}

/** Decorative hairlines. Extra horizontals are clipped by the board. */
function BoardLines() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {Array.from({ length: MAX_LINES }, (_, i) => (
        <span
          key={`h${i}`}
          data-board-line="h"
          className="absolute inset-x-0 h-px origin-left bg-line transition-colors duration-(--motion-theme)"
          style={{
            top: `calc(var(--board-label-h) + ${i} * var(--board-row-h) - 1px)`,
          }}
        />
      ))}

      {/* Desktop: 30 / 37 / 33 */}
      <span
        data-board-line="v"
        className="absolute inset-y-0 left-[30%] hidden w-px origin-top bg-line transition-colors duration-(--motion-theme) lg:block"
      />
      <span
        data-board-line="v"
        className="absolute inset-y-0 left-[67%] hidden w-px origin-top bg-line transition-colors duration-(--motion-theme) lg:block"
      />
      {/* Tablet: full-height middle line. Mobile: label sub-grid divider only. */}
      <span
        data-board-line="v"
        className="absolute top-0 left-1/2 h-(--board-label-h) w-px origin-top bg-line transition-colors duration-(--motion-theme) md:h-full lg:hidden"
      />
    </div>
  );
}
