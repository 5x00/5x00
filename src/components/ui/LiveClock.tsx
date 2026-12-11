"use client";

import { useSyncExternalStore } from "react";

// One shared minute ticker for every clock on the page.
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | undefined;

function schedule() {
  // Fire just after the next minute boundary, then re-arm.
  timer = setTimeout(
    () => {
      listeners.forEach((fn) => fn());
      schedule();
    },
    60_000 - (Date.now() % 60_000) + 50,
  );
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (listeners.size === 1) schedule();
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) clearTimeout(timer);
  };
}

const currentMinute = () => Math.floor(Date.now() / 60_000);

/** How the time is wrapped. */
const FORMATS = {
  plain: (t: string, z: string) => `${t} [${z}]`, // 21:14 [IST]
  square: (t: string, z: string) => `[ ${t} ${z} ]`, // [ 21:14 IST ] (footer)
  round: (t: string, z: string) => `(${t} ${z})`, // (21:14 IST) (lander, R6)
} as const;

/**
 * Live local time in one of FORMATS. Renders a placeholder on the server and
 * before hydration, so there is no mismatch.
 */
export function LiveClock({
  timeZone = "Asia/Kolkata",
  format = "plain",
  className = "",
}: {
  timeZone?: string;
  format?: keyof typeof FORMATS;
  className?: string;
}) {
  const minute = useSyncExternalStore(subscribe, currentMinute, () => null);

  if (minute === null) {
    return <span className={className}>{FORMATS[format]("--:--", "--")}</span>;
  }

  // en-IN gives "IST" for Asia/Kolkata; other zones fall back to GMT±n.
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).formatToParts(new Date(minute * 60_000));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";

  return (
    <time className={className} suppressHydrationWarning>
      {FORMATS[format](`${get("hour")}:${get("minute")}`, get("timeZoneName"))}
    </time>
  );
}
