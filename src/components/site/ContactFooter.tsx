import { BoardGrid } from "@/components/board/BoardGrid";
import { BackToTop } from "@/components/ui/BackToTop";
import { CopyEmail } from "@/components/ui/CopyEmail";
import { FaceMark } from "@/components/ui/FaceMark";
import { LiveClock } from "@/components/ui/LiveClock";
import { SocialLinks } from "@/components/ui/SocialLinks";
import type { SiteSettings } from "@/sanity/lib/types";

// Fixed text, not new Date(): with cacheComponents, reading the clock on
// the server opts the page out of prerendering. Update with the year.
const COPYRIGHT = "© 2026 day-dream";

/**
 * Contact footer (plan §4.6): the light board again, laid out on the same
 * grid as the lander so the page is bookended. Sits outside the home
 * ThemeZone, so the body is back on the light board by the time it's in view.
 * Shared with the work page (plan §5).
 *
 *   top row   location · live local time        socials (top-right cell)
 *   middle    footer headline at the hero scale
 *   bottom    large copy-on-click email          © line · Back to top
 */
export function ContactFooter({
  settings,
  location = "Kozhikode, India",
  timeZone = "Asia/Kolkata",
}: {
  settings: SiteSettings;
  location?: string;
  timeZone?: string;
}) {
  const headline = settings?.footerHeadline ?? "Let's make something [→]";
  // The headline's arrow becomes the face mark (eyes follow the cursor).
  const arrow = headline.indexOf("→");

  return (
    <BoardGrid
      as="footer"
      id="contact"
      aria-label="Contact"
      className="text-ink-strong!"
      fill
      rows={{ base: 5, md: 5, lg: 4 }}
      slots={{
        A0: <p>{location}</p>,
        B0: <LiveClock timeZone={timeZone} format="square" />,
        C1: settings && {
          content: <SocialLinks settings={settings} className="lg:flex-col" />,
          className: "z-30 max-lg:col-span-full max-lg:row-start-2",
        },
        A4: settings?.email && {
          content: (
            <CopyEmail
              email={settings.email}
              className="font-display text-xl underline-offset-4 hover:underline focus-visible:underline md:text-2xl"
            >
              {settings.email} [→]
            </CopyEmail>
          ),
          className:
            "z-30 flex items-end max-lg:col-span-full max-lg:row-start-5 lg:col-span-2",
        },
        C4: {
          content: (
            <>
              <p>{COPYRIGHT}</p>
              <BackToTop className="underline-offset-4 hover:underline focus-visible:underline" />
            </>
          ),
          className:
            "z-30 flex items-end justify-between gap-4 max-lg:col-span-full max-lg:row-start-6",
        },
      }}
    >
      <h2
        className={[
          "z-10 col-span-12 self-center px-(--board-gutter) font-display text-ink-strong",
          "row-start-3 row-end-5 text-hero-sm",
          "md:col-start-2 md:col-end-12 md:text-hero",
          "lg:col-start-2 lg:col-end-10",
        ].join(" ")}
      >
        {arrow < 0 ? (
          headline
        ) : (
          <>
            {headline.slice(0, arrow)}
            <FaceMark className="mx-[0.04em] -translate-y-[0.06em] align-middle" />
            {headline.slice(arrow + 1)}
          </>
        )}
      </h2>
    </BoardGrid>
  );
}
