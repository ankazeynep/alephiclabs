import type { NextConfig } from "next";

// STATIC_EXPORT=1 produces a fully static site in out/ (used for previews).
// The Services and Pricing pages were merged into /geo-aeo; old links keep working.
const nextConfig: NextConfig = process.env.STATIC_EXPORT
  ? { output: "export", trailingSlash: true, images: { unoptimized: true } }
  : {
      async redirects() {
        return [
          { source: "/services", destination: "/geo-aeo", permanent: true },
          { source: "/pricing", destination: "/geo-aeo#pricing", permanent: true },
        ];
      },
    };

export default nextConfig;
