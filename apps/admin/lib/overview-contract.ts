import { z } from "zod"

import { waitlistWhatsApp } from "./waitlist-contract"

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

export const overviewResponse = z.object({
  generated_at: z.iso.datetime(),
  timezone: z.literal("Africa/Lagos"),
  viewer: z.object({ name: z.string().min(1), role: z.string().min(1) }),
  notifications: z
    .object({
      unread_count: z.int().nonnegative(),
      recent: z
        .array(
          z.object({
            id: z.string().min(1),
            title: z.string().min(1),
            created_at: z.iso.datetime(),
            read: z.boolean(),
          })
        )
        .max(5),
    })
    .optional(),
  waitlist: z
    .object({
      daily_joins: metric,
      total: metric,
      joined_group: metric.optional(),
      trend,
      recent: z
        .array(
          z.object({
            id: z.string().min(1),
            full_name: z.string().min(1),
            whatsapp_number: waitlistWhatsApp.optional(),
            whatsapp_masked: z.string().regex(/^\+\d{1,3} [• ]+\d{4}$/u),
          })
        )
        .max(5)
        .optional(),
    })
    .optional(),
  members: z
    .object({
      daily_signups: metric,
      total_signups: metric,
      daily_subscriptions: metric.nullable(),
      subscribed_members: metric.nullable(),
      trend,
      recent: z
        .array(
          z.object({
            id: z.string().min(1),
            email: z.email(),
            joined_at: z.iso.datetime(),
          })
        )
        .max(5)
        .optional(),
    })
    .optional(),
})

export type Overview = z.infer<typeof overviewResponse>
export type OverviewMetric = z.infer<typeof metric>
export type OverviewPoint = z.infer<typeof trend>[number]

export function readPeriod(
  value: string | string[] | undefined
): OverviewPeriod {
  return overviewPeriod.safeParse(value).data ?? "daily"
}
