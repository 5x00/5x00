"use client";

import { useState } from "react";

/** Dev-only: flips <body data-theme> to preview the theme transition. */
export function ThemeToggle() {
  const [dark, setDark] = useState(false);

  function toggle() {
    const next = !dark;
    setDark(next);
    if (next) document.body.dataset.theme = "dark";
    else delete document.body.dataset.theme;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="fixed right-4 bottom-4 z-50 bg-ink px-3 py-2 text-label text-board"
    >
      [ Theme: {dark ? "dark" : "light"} ]
    </button>
  );
}
