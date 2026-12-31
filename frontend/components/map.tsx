"use client";

import dynamic from "next/dynamic";

export const LiveMap = dynamic(() => import("./map-view"), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-sky" />,
});
