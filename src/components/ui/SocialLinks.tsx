import { CopyEmail } from "@/components/ui/CopyEmail";
import type { SiteSettings } from "@/sanity/lib/types";

const link = "underline-offset-4 hover:underline focus-visible:underline";

/**
 * The CTA cluster shared by the lander and the footer (plan §4.1, §4.6):
 * Instagram, LinkedIn and, optionally, the copy-on-click email.
 */
export function SocialLinks({
  settings,
  email = true,
  className = "",
}: {
  settings: SiteSettings;
  email?: boolean;
  className?: string;
}) {
  if (!settings) return null;
  return (
    <ul className={`flex flex-wrap gap-x-5 gap-y-1 lg:flex-col ${className}`}>
      {settings.instagramUrl && (
        <li>
          <a
            href={settings.instagramUrl}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            Instagram [→]
          </a>
        </li>
      )}
      {settings.linkedinUrl && (
        <li>
          <a
            href={settings.linkedinUrl}
            target="_blank"
            rel="noreferrer"
            className={link}
          >
            LinkedIn [→]
          </a>
        </li>
      )}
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
