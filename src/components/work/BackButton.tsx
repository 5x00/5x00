"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { hasInAppHistory } from "@/lib/nav-history";

/**
 * [←] Back, fixed in the label row (plan §5). Router back when the visitor
 * came from inside the site (home comes back at its scroll position), else
 * "/". Difference blend so it reads over images and the dark board alike.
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
      className="fixed top-0 left-0 z-50 p-(--board-gutter) text-label font-bold text-white underline-offset-4 mix-blend-difference hover:underline focus-visible:underline"
    >
      [←] Back
    </Link>
  );
}
