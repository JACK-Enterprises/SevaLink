"use client";

import { useEffect, useState } from "react";
import { Volume2 } from "lucide-react";
import { cx } from "./ui";

/** Reads text aloud, for people who find reading hard. Uses the phone's own voice. */
export function Listen({ text, className }: { text: string; className?: string }) {
  const [can, setCan] = useState(false);
  useEffect(() => setCan("speechSynthesis" in window), []);
  if (!can) return null;
  return (
    <button
      type="button"
      onClick={() => {
        speechSynthesis.cancel();
        const say = new SpeechSynthesisUtterance(text);
        say.lang = "en-IN";
        say.rate = 0.9;
        speechSynthesis.speak(say);
      }}
      className={cx("inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-ink bg-white px-3 text-sm font-bold text-ink hover:bg-brand-tint", className)}
    >
      <Volume2 aria-hidden className="size-4" /> Listen
    </button>
  );
}
