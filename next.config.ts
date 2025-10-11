import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Skip ESLint during production builds when env is set
    ignoreDuringBuilds: process.env.ESLINT_IGNORE_DURING_BUILDS === "true",
  },
};

export default nextConfig;
