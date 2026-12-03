import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui"],
  // vinext does not route folders that start with a dot, so the platform
  // well-known URLs are rewritten to ordinary route handlers.
  rewrites: async () => [
    { source: "/.well-known/apple-app-site-association", destination: "/association/apple" },
    { source: "/.well-known/assetlinks.json", destination: "/association/android" },
  ],
}

export default nextConfig
