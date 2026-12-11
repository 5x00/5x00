"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const COPIED_MS = 1500;

/**
 * mailto: link that also copies the address and shows "Copied" for 1.5s
 * (plan §4.1). The mail client still opens; copying is a bonus that fails
 * silently where the Clipboard API is unavailable.
 */
export function CopyEmail({
  email,
  className = "",
  children,
}: {
  email: string;
  className?: string;
  children?: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), COPIED_MS);
    } catch {
      // No clipboard access: the mailto link still works.
    }
  }

  return (
    <a href={`mailto:${email}`} onClick={copy} className={className}>
      {children ?? email}
      <span aria-live="polite" className="ml-2 text-ink-muted">
        {copied ? "[ Copied ]" : ""}
      </span>
    </a>
  );
}
