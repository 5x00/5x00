import { CopyEmail } from "@/components/ui/CopyEmail";
import { LiveClock } from "@/components/ui/LiveClock";
import type { HomeData, LabelValue } from "@/sanity/lib/types";

type Home = NonNullable<HomeData["home"]>;

/**
 * About (R1, reference ref-about.png): a small label, a large centred
 * statement, then a profile card and a contact card. The portrait and extra
 * images are placed by <BoardImages> around this block, so the section is
 * transparent and keeps its content inside the centre column.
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
      <div className="mx-auto w-full max-w-[44rem]">
        <h2 id="about-label" className="mb-5 text-label uppercase opacity-60">
          {home.aboutLabel || "About me"}
        </h2>

        <p className="text-statement whitespace-pre-line">{home.aboutText}</p>

        <div className="mt-12 grid gap-4 md:grid-cols-[3fr_2fr]">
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
    <dt className="mb-1 text-[0.6875rem] tracking-wide uppercase opacity-55">
      {children}
    </dt>
  );
}

function ProfileCard({ facts }: { facts: LabelValue[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg bg-surface p-5 text-sm transition-colors duration-(--motion-theme)">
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
    <dl className="grid content-start gap-y-5 rounded-lg border border-line p-5 text-sm transition-colors duration-(--motion-theme)">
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
