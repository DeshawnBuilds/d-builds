import type { NextConfig } from "next";

// thedreamseries.com is Theo's own site. It lives in public/dream-series and is
// served from this project whenever a visitor arrives on that domain.
const onDreamSeries = [
  { type: "host" as const, value: "(?:www\\.)?thedreamseries\\.com" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      // D Builds pages never show on Theo's domain; send any other path home.
      {
        source: "/:path((?!dream-series/|_next/|\\.well-known/).+)",
        has: onDreamSeries,
        destination: "/",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: onDreamSeries, destination: "/dream-series/index.html" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
