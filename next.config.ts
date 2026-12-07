import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  eslint: {
    // Don't fail the build on ESLint errors (Vercel build was failing on config)
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Optional: ignore type errors during build if any remain
    ignoreBuildErrors: false,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
