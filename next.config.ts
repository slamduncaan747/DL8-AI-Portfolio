import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    // Files in public/ are checked with the server on every visit unless told otherwise. These rarely change:
    // use the saved copy for a day, and after that show it while a new one loads.
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }];
    return ["/loops/:file*", "/see/:file*", "/ski-hill.webp", "/ski-race.json", "/orbit-app/bank.js", "/orbit-app/winds.js"].map((source) => ({ source, headers: cache }));
  },
  async redirects() {
    // the old site's research page was the Melody Diffuser write-up
    return [
      { source: "/research", destination: "/melody-diffuser/write-up", permanent: true },
      // contact details are on the About page
      { source: "/contact", destination: "/about#contact", permanent: false },
    ];
  },
};

export default nextConfig;
