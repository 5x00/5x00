"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { hasInAppHistory } from "@/lib/nav-history";

/**
 * [←] Back, fixed in the label row (plan §5). Router back when the visitor
 * came from inside the site (home comes back at its scroll position), else
 * "/". A small board-coloured pill behind it keeps it readable (AA) over
 * the cover and gallery images; the text stays on the gutter line.
 */
export function BackButton() {
  const router = useRouter();
  return (
    <Link
      href="/"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        if (hasInAppHistory()) router.back();
        else router.push("/");
      }}
      className="fixed top-[calc(var(--board-gutter)-0.25rem)] left-[calc(var(--board-gutter)-0.625rem)] z-50 rounded-full bg-board/85 px-2.5 py-1 text-label font-bold text-ink underline-offset-4 backdrop-blur-sm hover:underline focus-visible:underline"
    >
      [←] Back
    </Link>
  );
}
