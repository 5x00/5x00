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

export { gsap, Flip, ScrollTrigger, SplitText, useGSAP };
