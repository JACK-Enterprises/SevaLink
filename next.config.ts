import type { NextConfig } from "next";

// NEXT_PUBLIC_STATIC_SITE builds plain files for GitHub Pages: no server, so no database.
const nextConfig: NextConfig = {
  devIndicators: false,
  ...(process.env.NEXT_PUBLIC_STATIC_SITE && {
    output: "export",
    basePath: process.env.NEXT_PUBLIC_BASE_PATH,
    trailingSlash: true, // so a refreshed or shared link finds its page
  }),
};

export default nextConfig;
