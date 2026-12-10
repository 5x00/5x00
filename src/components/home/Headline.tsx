/**
 * Lander headline (plan §4.1). The <h1> carries the real text for assistive
 * tech and SEO; the visible copy is one aria-hidden span per glyph
 * (`data-char`), which the loader (2.2) and carrom physics (2.3) animate.
 *
 * Mobile: "Hello I'm" / "Subin" / "Krishna" on three lines.
 * md and up: two lines, as in the reference.
 */
export function Headline({
  line1,
  line2,
  className = "",
}: {
  line1: string;
  line2: string;
  className?: string;
}) {
  return (
    <h1 className={className}>
      <span className="sr-only">{`${line1} ${line2}`}</span>
      <span aria-hidden className="block">
        <Line text={line1} />
        <Line text={line2} breakWordsOnMobile />
      </span>
    </h1>
  );
}

function Line({
  text,
  breakWordsOnMobile = false,
}: {
  text: string;
  breakWordsOnMobile?: boolean;
}) {
  const words = text.split(" ").filter(Boolean);
  return (
    <span className="block">
      {words.map((word, w) => (
        <span key={w}>
          {w > 0 && (breakWordsOnMobile ? <MobileBreak /> : " ")}
          <span className="inline-block whitespace-nowrap">
            {Array.from(word).map((char, c) => (
              <span key={c} data-char className="inline-block">
                {char}
              </span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/** A line break below md, a normal space from md up. */
function MobileBreak() {
  return (
    <>
      <br className="md:hidden" />
      <span className="hidden md:inline"> </span>
    </>
  );
}
