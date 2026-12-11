import { CopyEmail } from "@/components/ui/CopyEmail";
import type { SiteSettings } from "@/sanity/lib/types";

// min-h-6 makes each link a ≥24px tall target (WCAG 2.5.8, 5.1).
const link =
  "inline-flex min-h-6 items-center underline-offset-4 hover:underline focus-visible:underline";

/**
 * External links from Site settings. Portfolio shows "[ Soon ]" until its
 * URL is set (R5).
 *
 *   <SocialLinks>  Instagram, LinkedIn, Showreel, Portfolio (footer)
 *   <SocialList>   Instagram, LinkedIn                    (lander, R6)
 *   <WorkList>     Portfolio, Showreel, email             (lander, R6)
 */
type Props = { settings: SiteSettings; className?: string };

function External({ label, href }: { label: string; href?: string }) {
  if (!href) return null;
  return (
    <li>
      <a href={href} target="_blank" rel="noreferrer" className={link}>
        {label} [→]
      </a>
    </li>
  );
}

function Portfolio({ href }: { href?: string }) {
  return (
    <li>
      {href ? (
        <a href={href} target="_blank" rel="noreferrer" className={link}>
          Portfolio [→]
        </a>
      ) : (
        <span className="inline-flex min-h-6 items-center text-ink-muted">
          Portfolio [ Soon ]
        </span>
      )}
    </li>
  );
}

export function SocialLinks({ settings, className = "" }: Props) {
  if (!settings) return null;
  return (
    <ul className={`flex flex-wrap gap-x-5 ${className}`}>
      <External label="Instagram" href={settings.instagramUrl} />
      <External label="LinkedIn" href={settings.linkedinUrl} />
      <External label="Showreel" href={settings.showreelUrl} />
      <Portfolio href={settings.portfolioUrl} />
    </ul>
  );
}

export function SocialList({ settings, className = "" }: Props) {
  if (!settings) return null;
  return (
    <ul className={`flex flex-col ${className}`}>
      <External label="Instagram" href={settings.instagramUrl} />
      <External label="LinkedIn" href={settings.linkedinUrl} />
    </ul>
  );
}

export function WorkList({ settings, className = "" }: Props) {
  if (!settings) return null;
  return (
    <ul className={`flex flex-col ${className}`}>
      <Portfolio href={settings.portfolioUrl} />
      <External label="Showreel" href={settings.showreelUrl} />
      <li>
        <CopyEmail email={settings.email} className={link}>
          {settings.email} [→]
        </CopyEmail>
      </li>
    </ul>
  );
}
