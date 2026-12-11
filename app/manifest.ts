import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SevaLink",
    short_name: "SevaLink",
    description: "Trusted home help nearby",
    start_url: "/client",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#d2e823",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
