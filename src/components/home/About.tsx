import { CopyEmail } from "@/components/ui/CopyEmail";
import { LiveClock } from "@/components/ui/LiveClock";
import type { HomeData, LabelValue } from "@/sanity/lib/types";

type Home = NonNullable<HomeData["home"]>;

/**
 * About (R1, revised R3): the label and statement on the left, the profile
 * and contact cards stacked on the right, with space between (lg). Below lg
 * everything stacks. The portrait and extra images are placed by
 * <BoardImages> around this block (portrait left of it, extras at the right
 * edge), so the content stays between ~22% and ~80% of the width on lg.
 */
export function About({
  home,
  settings,
}: {
  home: Home;
  settings: HomeData["settings"];
}) {
  const facts = home.profileFacts ?? [];

  return (
    <section
      aria-labelledby="about-label"
      className="relative z-10 flex px-(--board-gutter) pt-[26svh] pb-[16svh] md:pt-[26svh] lg:min-h-svh lg:items-center lg:py-[14svh]"
    >
      <div className="mx-auto grid w-full max-w-[44rem] gap-12 lg:mx-0 lg:ml-[22%] lg:w-[58%] lg:max-w-none lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-center lg:gap-x-[6vw]">
        <div>
          <h2 id="about-label" className="mb-5 text-label uppercase opacity-60">
            {home.aboutLabel || "About me"}
          </h2>
          <p className="text-statement whitespace-pre-line">{home.aboutText}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-[3fr_2fr] lg:grid-cols-1">
          {facts.length > 0 && <ProfileCard facts={facts} />}
          <ContactCard
            email={settings?.email}
            location={home.location}
            timeZone={home.timeZone}
          />
        </div>
      </div>
    </section>
  );
}

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <dt className="mb-1 text-label tracking-wide uppercase opacity-55">
      {children}
    </dt>
  );
}

function ProfileCard({ facts }: { facts: LabelValue[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg bg-surface p-5 text-sm font-medium transition-colors duration-(--motion-theme)">
      {facts.map((fact) => (
        <div key={fact.label}>
          <CardLabel>{fact.label}</CardLabel>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ContactCard({
  email,
  location,
  timeZone,
}: {
  email?: string;
  location?: string;
  timeZone?: string;
}) {
  return (
    <dl className="grid content-start gap-y-5 rounded-lg border border-line p-5 text-sm font-medium transition-colors duration-(--motion-theme)">
      {email && (
        <div>
          <CardLabel>Email</CardLabel>
          <dd>
            <CopyEmail
              email={email}
              className="text-base underline-offset-4 hover:underline focus-visible:underline"
            />
          </dd>
        </div>
      )}
      {location && (
        <div>
          <CardLabel>Location</CardLabel>
          <dd>
            {location}
            <br />
            <LiveClock timeZone={timeZone} className="opacity-70" />
          </dd>
        </div>
      )}
    </dl>
  );
}
