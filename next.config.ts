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
  // Der OEKS15-Lookup (src/data/oeks15_grid.*) wird zur Laufzeit per fs gelesen.
  // Vercel muss diese Datendateien ins Serverless-Bundle der Resilience-Route packen.
  outputFileTracingIncludes: {
    "/api/resilience": ["./src/data/**"],
  },
};

export default nextConfig;
