"use client";

/**
 * Single entry point for GSAP. Import gsap and its plugins from here, never
 * from "gsap/*" directly, so the plugins are registered exactly once.
 */
import { gsap } from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger, Flip, SplitText);

// A refresh briefly un-pins pinned sections, which drops keyboard focus
// inside them (5.1: tabbing through Selected Works lost focus when a card
// image loaded). Put focus back where it was, without scrolling.
if (typeof window !== "undefined") {
  let focused: Element | null = null;
  ScrollTrigger.addEventListener("refreshInit", () => {
    focused = document.activeElement;
  });
  ScrollTrigger.addEventListener("refresh", () => {
    if (
      focused instanceof HTMLElement &&
      focused !== document.body &&
      focused.isConnected &&
      document.activeElement !== focused
    )
      focused.focus({ preventScroll: true });
    focused = null;
  });
}

export { gsap, Flip, ScrollTrigger, SplitText, useGSAP };
