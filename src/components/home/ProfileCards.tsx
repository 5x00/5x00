import { CopyEmail } from "@/components/ui/CopyEmail";
import { LiveClock } from "@/components/ui/LiveClock";
import { SocialLinks } from "@/components/ui/SocialLinks";
import type { LabelValue, SiteSettings } from "@/sanity/lib/types";

/** Profile and contact cards (R1 About, on the lander since R4). */

function CardLabel({ children }: { children: React.ReactNode }) {
  return (
    <dt className="mb-1 text-label tracking-wide uppercase opacity-55">
      {children}
    </dt>
  );
}

export function ProfileCard({ facts }: { facts: LabelValue[] }) {
  if (!facts.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg bg-surface/90 p-5 text-sm font-medium backdrop-blur-sm transition-colors duration-(--motion-theme)">
      {facts.map((fact) => (
        <div key={fact.label}>
          <CardLabel>{fact.label}</CardLabel>
          <dd>{fact.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Email, location + live time, and the external links (bold, R5). */
export function ContactCard({
  settings,
  location,
  timeZone,
}: {
  settings: SiteSettings;
  location?: string;
  timeZone?: string;
}) {
  const email = settings?.email;
  return (
    <dl className="grid content-start gap-y-5 rounded-lg border border-line bg-board/80 p-5 text-sm font-medium backdrop-blur-sm transition-colors duration-(--motion-theme)">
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
      {settings && (
        <div>
          <CardLabel>Links</CardLabel>
          <dd>
            <SocialLinks settings={settings} className="font-bold" />
          </dd>
        </div>
      )}
    </dl>
  );
}
