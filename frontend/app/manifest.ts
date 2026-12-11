import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SevaLink",
    short_name: "SevaLink",
    description: "Trusted home help nearby",
    start_url: `${base}/client`,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#d2e823",
    icons: [{ src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml" }],
  };
}
