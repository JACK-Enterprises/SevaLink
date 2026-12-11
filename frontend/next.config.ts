import type { NextConfig } from "next";

// The API runs in ../backend. The browser only ever talks to this app, which passes /api on.
// This is fixed at build time.
const api = process.env.BACKEND_URL || "http://127.0.0.1:4000";

// NEXT_PUBLIC_STATIC_SITE builds plain files for GitHub Pages: no server, so no database.
const nextConfig: NextConfig = {
  devIndicators: false,
  ...(process.env.NEXT_PUBLIC_STATIC_SITE
    ? {
        output: "export",
        basePath: process.env.NEXT_PUBLIC_BASE_PATH,
        trailingSlash: true, // so a refreshed or shared link finds its page
      }
    : {
        rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
      }),
};

export default nextConfig;
