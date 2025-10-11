import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Always skip ESLint during production builds on Vercel
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Do not fail the production build on type errors (Vercel CI leniency)
    ignoreBuildErrors: true,
  },
};

export default nextConfig;
