import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@viralforge/ui"],
  experimental: {
    typedRoutes: true,
  },
};

export default nextConfig;
