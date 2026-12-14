import { z } from "zod"

export const realtimeSubscription = z.object({
  ticket: z.string().min(1).max(128),
  url: z.string().regex(/^wss?:\/\/[^?#]+\/v1\/realtime$/),
})

export type RealtimeSubscription = z.infer<typeof realtimeSubscription>
