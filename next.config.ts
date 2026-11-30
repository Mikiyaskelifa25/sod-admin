import type { NextConfig } from "next";

const devOrigin = process.env.DEV_ALLOWED_ORIGIN?.trim();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  ...(devOrigin ? { allowedDevOrigins: [devOrigin] } : {}),
};

export default nextConfig;
