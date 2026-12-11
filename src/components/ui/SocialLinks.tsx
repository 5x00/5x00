import { CopyEmail } from "@/components/ui/CopyEmail";
import type { SiteSettings } from "@/sanity/lib/types";

const link = "underline-offset-4 hover:underline focus-visible:underline";

/**
 * External links shared by the lander's contact card and the footer:
 * Instagram, LinkedIn, Showreel, Portfolio and, optionally, the
 * copy-on-click email. Portfolio shows "[ Soon ]" until its URL is set in
 * Site settings (R5).
 */
export function SocialLinks({
  settings,
  email = false,
  className = "",
}: {
  settings: SiteSettings;
  email?: boolean;
  className?: string;
}) {
  if (!settings) return null;
  const external = [
    { label: "Instagram", href: settings.instagramUrl },
    { label: "LinkedIn", href: settings.linkedinUrl },
    { label: "Showreel", href: settings.showreelUrl },
  ].filter((l) => l.href);

  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 ${className}`}>
      {external.map(({ label, href }) => (
        <li key={label}>
          <a href={href} target="_blank" rel="noreferrer" className={link}>
            {label} [→]
          </a>
        </li>
      ))}
      <li>
        {settings.portfolioUrl ? (
          <a
            href={settings.portfolioUrl}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            Portfolio [→]
          </a>
        ) : (
          <span className="opacity-50">Portfolio [ Soon ]</span>
        )}
      </li>
      {email && (
        <li>
          <CopyEmail email={settings.email} className={link}>
            {settings.email} [→]
          </CopyEmail>
        </li>
      )}
    </ul>
  );
}
