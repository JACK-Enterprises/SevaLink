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
        headers: async () => [{
          source: "/:path*",
          headers: [
            { key: "X-Frame-Options", value: "SAMEORIGIN" },
            { key: "X-Content-Type-Options", value: "nosniff" },
            { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // map tiles need the site's name
            { key: "Permissions-Policy", value: "geolocation=(self), camera=(self), microphone=()" },
          ],
        }],
        rewrites: async () => [{ source: "/api/:path*", destination: `${api}/api/:path*` }],
      }),
};

export default nextConfig;
