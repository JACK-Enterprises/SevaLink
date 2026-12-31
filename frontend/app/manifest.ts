import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LabourSathi",
    short_name: "LabourSathi",
    description: "Find Work. Find Workers.",
    start_url: `${base}/customer`,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b1a5c",
    id: `${base}/customer`,
    orientation: "portrait",
    categories: ["business", "lifestyle"],
    icons: [
      { src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml" },
      { src: `${base}/icon-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${base}/icon-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${base}/icon-maskable-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
