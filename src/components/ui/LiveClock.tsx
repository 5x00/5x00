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

/**
 * Live local time, e.g. "21:14 [IST]". Renders a placeholder on the server
 * and before hydration, so there's no mismatch.
 */
export function LiveClock({
  timeZone = "Asia/Kolkata",
  bracketed = false,
  className = "",
}: {
  timeZone?: string;
  /** Board-label style: "[ 21:14 IST ]" instead of "21:14 [IST]". */
  bracketed?: boolean;
  className?: string;
}) {
  const minute = useSyncExternalStore(subscribe, currentMinute, () => null);

  if (minute === null) {
    return (
      <span className={className}>{bracketed ? "[ --:-- ]" : "--:--"}</span>
    );
  }

  // en-IN gives "IST" for Asia/Kolkata; other zones fall back to GMT±n.
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "short",
  }).formatToParts(new Date(minute * 60_000));
  const get = (type: string) => parts.find((p) => p.type === type)?.value;

  return (
    <time className={className} suppressHydrationWarning>
      {bracketed
        ? `[ ${get("hour")}:${get("minute")} ${get("timeZoneName")} ]`
        : `${get("hour")}:${get("minute")} [${get("timeZoneName")}]`}
    </time>
  );
}
