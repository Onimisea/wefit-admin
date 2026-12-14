import { z } from "zod"

export const overviewPeriod = z.enum(["daily", "weekly", "monthly", "yearly"])
export type OverviewPeriod = z.infer<typeof overviewPeriod>

const metric = z.object({
  value: z.int().nonnegative(),
  change_pct: z.number().nullable(),
})

const trend = z
  .array(
    z.object({
      start: z.iso.date(),
      count: z.int().nonnegative(),
    })
  )
  .max(52)

const moment = z.iso.datetime({ offset: true })

export const overviewResponse = z.object({
  generated_at: moment,
  timezone: z.literal("Africa/Lagos"),
  // The API sends none yet; the toolbar shows an empty list until it does.
  notifications: z
    .object({
      unread_count: z.int().nonnegative(),
      recent: z
        .array(
          z.object({
            id: z.string().min(1),
            title: z.string().min(1),
            created_at: moment,
            read: z.boolean(),
          })
        )
        .max(5),
    })
    .optional(),
  waitlist: z.object({
    daily_joins: metric,
    total: metric,
    joined_group: metric,
    trend,
    // A damaged entry is shown as it is, so its text is not checked further.
    recent: z
      .array(
        z.object({
          id: z.uuid(),
          full_name: z.string(),
          whatsapp_number: z.string(),
        })
      )
      .max(5),
  }),
  users: z.object({
    daily_signups: metric,
    total_signups: metric,
    trend,
    recent: z
      .array(z.object({ id: z.uuid(), email: z.string(), joined_at: moment }))
      .max(5),
  }),
})

export type Overview = z.infer<typeof overviewResponse>
export type OverviewMetric = z.infer<typeof metric>
export type OverviewPoint = z.infer<typeof trend>[number]

export function readPeriod(
  value: string | string[] | undefined
): OverviewPeriod {
  return overviewPeriod.safeParse(value).data ?? "daily"
}
