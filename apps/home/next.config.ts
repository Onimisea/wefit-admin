import type { NextConfig } from "next"

const documentPolicy =
  "base-uri 'self'; object-src 'none'; frame-ancestors 'self'"
const documentHeaders = [
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
]

const nextConfig: NextConfig = {
  transpilePackages: ["@workspace/ui", "@workspace/api"],
  poweredByHeader: false,
  headers: () => [
    {
      source: "/",
      headers: [
        {
          key: "Content-Security-Policy",
          value: documentPolicy,
        },
        ...documentHeaders,
      ],
    },
    {
      source: "/waitlist",
      headers: [
        {
          key: "Content-Security-Policy",
          value: `${documentPolicy}; form-action 'none'`,
        },
        ...documentHeaders,
      ],
    },
  ],
  // vinext does not route folders that start with a dot, so the platform
  // well-known URLs are rewritten to ordinary route handlers.
  rewrites: async () => [
    {
      source: "/.well-known/apple-app-site-association",
      destination: "/association/apple",
    },
    {
      source: "/.well-known/assetlinks.json",
      destination: "/association/android",
    },
  ],
}

export default nextConfig
