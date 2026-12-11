"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Whether this tab has made a client-side navigation since it loaded, i.e.
 * whether router.back() stays inside the site. [←] Back uses it (plan §5):
 * with history it goes back (home restores its scroll), else it pushes "/".
 */
let navigated = false;
export const hasInAppHistory = () => navigated;

/** Mount once in the site layout. Renders nothing. */
export function NavHistory() {
  const pathname = usePathname();
  const first = useRef(pathname);
  useEffect(() => {
    if (pathname !== first.current) navigated = true;
  }, [pathname]);
  return null;
}
