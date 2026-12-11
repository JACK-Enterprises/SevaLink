"use client";

import dynamic from "next/dynamic";

export const LiveMap = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="grid h-full w-full animate-pulse place-items-center bg-[#e9e8e3] text-ink-2">Loading map…</div>,
});
