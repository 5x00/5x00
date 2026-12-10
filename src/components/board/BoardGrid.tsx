import type { CSSProperties, ReactNode } from "react";

/**
 * The board (plan §2.1, revised 2026-12-10): an invisible layout grid. No
 * hairlines or column letters are drawn; the board gives every section the
 * same cells, rhythm and background.
 *
 * Slots are named column letter + row number:
 *   A0 / B0 / C0  short top row (CTAs, small labels)
 *   A1 … C8       content rows, top to bottom
 *
 * Layout by breakpoint:
 *   lg (≥1024)  3 columns, 30 / 37 / 33. Slots sit in their own cell.
 *   md (≥768)   2 columns. Content slots flow in reading order.
 *   base        1 column (top row keeps 2 columns). Slots flow.
 * `rows` sets how many content rows the board has at each size; pass a
 * `{ content, className }` slot to override placement below lg.
 * `fill` makes the board exactly one screen tall.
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
  /** Fit the board to the viewport height (100svh). */
  fill?: boolean;
  /** Paint the board colour. Off = transparent, so a layer behind shows. */
  background?: boolean;
  /** Content placed on the 12-column overlay, e.g. a spanning headline. */
  children?: ReactNode;
  id?: string;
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
const TOP_CELL: Record<Col, string> = {
  A: "flex",
  B: "flex",
  C: "hidden lg:flex",
};
const COLS: Col[] = ["A", "B", "C"];

const ROWS_TEMPLATE =
  "grid-rows-[var(--board-label-h)_repeat(var(--rows),var(--board-row-h))] auto-rows-(--board-row-h)";
const FILL =
  "min-h-svh [--board-row-h:calc((100svh_-_var(--board-label-h))/var(--rows))]";

function unpack(value: SlotValue | undefined) {
  if (value && typeof value === "object" && "content" in value) {
    return value;
  }
  return { content: value, className: undefined };
}

export function BoardGrid({
  slots = {},
  rows,
  fill = false,
  background = true,
  children,
  id,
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
      id={id}
      aria-label={ariaLabel}
      style={rowVars}
      className={[
        // overflow-x only: images may bleed sideways (clipped) or down into
        // the next section (visible).
        "relative isolate grid overflow-x-clip text-label text-ink",
        background ? "bg-board" : "",
        "transition-[background-color,color] duration-(--motion-theme) ease-expo-in-out",
        "[--rows:var(--rows-base)] md:[--rows:var(--rows-md)] lg:[--rows:var(--rows-lg)]",
        "grid-cols-1 md:grid-cols-2 lg:grid-cols-[30fr_37fr_33fr]",
        ROWS_TEMPLATE,
        fill ? FILL : "",
        className,
      ].join(" ")}
    >
      {/* Top row is always present so flowing slots below lg start in row 2. */}
      <div className="col-span-full row-start-1 grid grid-cols-2 lg:grid-cols-[30fr_37fr_33fr]">
        {COLS.map((col) => {
          const slot = unpack(slots[`${col}0`]);
          return (
            <div
              key={col}
              data-slot={`${col}0`}
              className={`${TOP_CELL[col]} items-start gap-2 p-(--board-gutter) ${slot.className ?? ""}`}
            >
              {slot.content}
            </div>
          );
        })}
      </div>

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
