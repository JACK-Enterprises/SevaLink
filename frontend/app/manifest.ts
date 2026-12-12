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
    theme_color: "#d2e823",
    icons: [{ src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml" }],
  };
}
