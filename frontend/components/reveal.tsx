"use client";

import { useEffect, useRef } from "react";

/**
 * Slides or pops its child in when it scrolls into view.
 * Content is visible by default: only things still below the screen are hidden first.
 */
export function Reveal({ children, from = "up", delay = 0, className }: {
  children: React.ReactNode;
  from?: "up" | "left" | "right" | "pop";
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || el.getBoundingClientRect().top < innerHeight) return;
    el.dataset.reveal = from;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      el.dataset.shown = "";
      io.disconnect();
    }, { threshold: 0.15 });
    io.observe(el);
    return () => {
      io.disconnect();
      delete el.dataset.reveal;
      delete el.dataset.shown;
    };
  }, [from]);
  return (
    <div ref={ref} className={className} style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  );
}
