import { z } from "zod"

export const viewRequest = z.strictObject({
  page: z.enum(["overview", "users", "waitlists"]),
})
export type ViewedPage = z.infer<typeof viewRequest>["page"]
