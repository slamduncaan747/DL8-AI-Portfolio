import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import type { NextConfig } from "next";

// a fingerprint of the footage, added to its addresses so that a new clip never waits for an old saved copy to expire
const footage = createHash("sha256");
for (const file of readdirSync("public/loops").sort()) footage.update(file).update(readFileSync(`public/loops/${file}`));

const nextConfig: NextConfig = {
  env: { FOOTAGE: footage.digest("hex").slice(0, 8) },
  async headers() {
    // Files in public/ are checked with the server on every visit unless told otherwise. These rarely change:
    // use the saved copy for a day, and after that show it while a new one loads.
    const cache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=2592000" }];
    return ["/loops/:file*", "/see/:file*", "/ski-hill.webp", "/ski-race.json", "/orbit-app/bank.js", "/orbit-app/winds.js", "/barista-app/latte.json", "/barista-app/mujoco.wasm", "/barista-app/mujoco.js"].map((source) => ({ source, headers: cache }));
  },
  async redirects() {
    // the old site's research page was the Melody Diffuser write-up
    return [
      { source: "/research", destination: "/melody-diffuser/write-up", permanent: true },
      // the benchmark’s repo is called coffee-bench
      { source: "/coffee-bench", destination: "/barista-bench", permanent: false },
      // contact details are on the About page
      { source: "/contact", destination: "/about#contact", permanent: false },
    ];
  },
};

export default nextConfig;
