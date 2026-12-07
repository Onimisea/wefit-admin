import { z } from "zod"

// The browser opens a socket to whatever host this names, so only AWS AppSync hosts are accepted.
const appSyncHost = (service: "api" | "realtime-api") =>
  new RegExp(
    `^[a-z0-9]{10,40}\\.appsync-${service}\\.[a-z0-9-]+\\.amazonaws\\.com$`
  )

export const realtimeChannel = z.enum(["/admin/waitlist", "/admin/members"])

export const realtimeSubscription = z.object({
  token: z
    .string()
    .max(2048)
    .regex(/^[\w.-]+$/),
  expires_at: z.int().positive(),
  http_domain: z.string().regex(appSyncHost("api")),
  realtime_domain: z.string().regex(appSyncHost("realtime-api")),
  channels: z.array(realtimeChannel).min(1).max(2),
})

export type RealtimeSubscription = z.infer<typeof realtimeSubscription>
