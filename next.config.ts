import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Enable standalone output for Docker deployments
  output: "standalone",

  experimental: {
    // Optimize imports for large packages (reduces cold start time)
    optimizePackageImports: ["@aws-sdk/client-s3", "lucide-react"],
  },
};

export default nextConfig;
