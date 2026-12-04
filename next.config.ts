import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep bundling scoped to this project, even if a parent has a lockfile.
  turbopack: { root: process.cwd() },
};

export default nextConfig;
