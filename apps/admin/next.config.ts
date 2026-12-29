import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function loadMonorepoRootEnv() {
  const rootEnvPath = path.resolve(process.cwd(), "..", "..", ".env.local");
  if (!fs.existsSync(rootEnvPath)) return;
  for (const line of fs.readFileSync(rootEnvPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    if (process.env[key]) continue;
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadMonorepoRootEnv();

const nextConfig: NextConfig = {
  transpilePackages: ["@hms/ui", "@hms/types", "@hms/database", "@hms/notifications"],
  compress: true,
  poweredByHeader: false,
  images: { unoptimized: true },
};

export default nextConfig;
