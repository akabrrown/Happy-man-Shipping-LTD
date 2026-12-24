import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@hms/ui", "@hms/types", "@hms/database", "@hms/notifications"],
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default nextConfig;
