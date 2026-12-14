import { z } from "zod"

import { adminTimeZone, formatAdminDate, formatAdminTime } from "./admin-date"

import { signinCode, signinPassword } from "./signin-contract"

export const waitlistStatus = z.enum(["confirmed", "joined_group"])
export type WaitlistStatus = z.infer<typeof waitlistStatus>
export const waitlistStatusLabel = {
  confirmed: "Awaiting group",
  joined_group: "Joined group",
} satisfies Record<WaitlistStatus, string>
export const waitlistPageSizes = [20, 50, 100] as const
export const defaultWaitlistPageSize = waitlistPageSizes[0]
export const waitlistPageSize = z.literal(waitlistPageSizes)
export type WaitlistPageSize = z.infer<typeof waitlistPageSize>
export const waitlistSort = z.enum(["-created", "created", "email", "-email"])
export type WaitlistSort = z.infer<typeof waitlistSort>
export const waitlistSearchMaxLength = 254

const id = z.uuid()
const revision = z.int().positive()
const timestamp = z.iso.datetime({ offset: true })
const pageNumber = z.int().min(1).max(1_000_000)
export const waitlistWhatsApp = z.string().regex(/^\+[1-9]\d{7,14}$/)

// A damaged entry is listed and flagged, so what a person wrote is not checked again here.
export const waitlistEntry = z.object({
  id,
  revision: z.int(),
  status: waitlistStatus,
  email: z.string(),
  whatsapp_number: z.string(),
  full_name: z.string(),
  wellness_goal: z.string(),
  created_at: timestamp,
  updated_at: timestamp,
  email_verified_at: timestamp,
  group_joined_at: timestamp.nullable(),
  damaged: z.boolean(),
})

export const waitlistPage = z.object({
  items: z.array(waitlistEntry).max(Math.max(...waitlistPageSizes)),
  pagination: z.object({
    page: pageNumber,
    limit: waitlistPageSize,
    total: z.int().nonnegative(),
    total_pages: z.int().nonnegative(),
    has_next: z.boolean(),
    has_previous: z.boolean(),
  }),
})

export const waitlistListInput = z.strictObject({
  status: waitlistStatus.optional(),
  search: z
    .string()
    .trim()
    .max(waitlistSearchMaxLength)
    .regex(/^[^\u0000]*$/)
    .optional(),
  sort: waitlistSort.optional(),
  page: pageNumber.optional(),
  limit: waitlistPageSize.optional(),
  /** Set on what the portal reads for itself, so it adds no line to the record. */
  background: z.literal(true).optional(),
})

export const waitlistPatchInput = z.strictObject({
  id,
  revision,
  change: z
    .strictObject({
      status: z.literal("joined_group").optional(),
      full_name: z.string().min(1).max(256).optional(),
      wellness_goal: z.string().min(1).max(2048).optional(),
    })
    .refine((change) =>
      Object.values(change).some((value) => value !== undefined)
    ),
})

export const waitlistRequest = z.discriminatedUnion("action", [
  waitlistListInput.extend({ action: z.literal("list") }),
  waitlistPatchInput.extend({ action: z.literal("patch") }),
  // Deleting verifies the person again, with their password and a code.
  z.strictObject({
    action: z.literal("delete"),
    id,
    revision,
    password: signinPassword,
    code: signinCode,
  }),
])

export const waitlistDeleted = z.object({ deleted: z.literal(true) })

export type WaitlistEntry = z.infer<typeof waitlistEntry>
export type WaitlistPage = z.infer<typeof waitlistPage>
export type WaitlistListInput = z.infer<typeof waitlistListInput>
export type WaitlistRequest = z.infer<typeof waitlistRequest>

export function matchesWaitlistEntry(
  entry: Pick<
    WaitlistEntry,
    "full_name" | "whatsapp_number" | "wellness_goal" | "status"
  >,
  value: string
) {
  const term = value.trim().toLowerCase()
  if (!term) return false

  const number = term.replace(/[ -]/g, "")
  return (
    [
      entry.full_name,
      entry.wellness_goal,
      entry.status,
      waitlistStatusLabel[entry.status],
    ].some((field) => field.toLowerCase().includes(term)) ||
    (number.length > 0 && entry.whatsapp_number.includes(number))
  )
}

const lagosDay = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "short",
  timeZone: adminTimeZone,
})

export function summarizeRetainedWaitlist(
  page: WaitlistPage | null,
  asOf: number
) {
  // More pages mean this one is only a subset of the retained entries.
  if (!page || page.pagination.has_previous || page.pagination.has_next)
    return undefined

  const today = lagosDay.format(asOf)
  return {
    today: page.items.filter(
      (entry) => lagosDay.format(Date.parse(entry.created_at)) === today
    ).length,
    total: page.items.length,
    joined: page.items.filter((entry) => entry.status === "joined_group")
      .length,
  }
}

export function formatWaitlistDate(at: string, includeTimezone = false) {
  const timestamp = Date.parse(at)
  return `${formatAdminDate(timestamp)}, ${formatAdminTime(timestamp)}${includeTimezone ? " WAT" : ""}`
}
