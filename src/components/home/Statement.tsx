/**
 * The lander statement (R4). Its first sentence, if short, is split into one
 * aria-hidden span per glyph (`data-char`): the loader reveals them and the
 * carrom physics (2.3) lets you flick them. The rest of the text is the
 * page's LCP element (5.1), so it is visible from first paint: the whole
 * paragraph only rises into place by CSS (globals.css), while the letters
 * still come in with the JS intro. The real text is in an sr-only copy for
 * assistive tech.
 */
const LEAD_MAX = 48;

/** "Hello, I'm Subin Krishna. More text…" → lead + rest. */
export function splitLead(text: string): { lead: string | null; rest: string } {
  const match = text.match(/^([^\n]*?[.!?])(\s+|$)/);
  if (!match || match[1].length > LEAD_MAX) return { lead: null, rest: text };
  return { lead: match[1], rest: text.slice(match[0].length) };
}

export function Statement({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const { lead, rest } = splitLead(text.trim());
  return (
    <p data-statement className={className}>
      <span className="sr-only">{text}</span>
      {/* data-text: its line boxes are the statement's text area (R7). */}
      <span aria-hidden data-text>
        {lead && (
          <span data-lead>
            <Glyphs text={lead} />
          </span>
        )}
        {lead && rest && " "}
        {rest && <span className="whitespace-pre-line">{rest}</span>}
      </span>
    </p>
  );
}

/** Words stay unbreakable; each character is its own inline-block span. */
function Glyphs({ text }: { text: string }) {
  const words = text.split(" ").filter(Boolean);
  return (
    <>
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, c) => (
              <span key={c} data-char className="inline-block">
                {char}
              </span>
            ))}
          </span>
        </span>
      ))}
    </>
  );
}
