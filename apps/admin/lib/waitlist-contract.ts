import { z } from "zod"

import {
  flowHandle,
  passkeyChallenge,
  signinCompletion,
  signinPassword,
} from "./signin-contract"

export const waitlistStatus = z.enum(["confirmed", "joined_group"])
export type WaitlistStatus = z.infer<typeof waitlistStatus>
export const waitlistStatusLabel = {
  confirmed: "Awaiting group",
  joined_group: "Joined group",
} satisfies Record<WaitlistStatus, string>
export const waitlistPageSize = 20

const id = z.uuidv7()
const revision = z.int().positive()
const timestamp = z.int().nonnegative().max(8_640_000_000_000)
const cursor = z.string().min(1).max(2048)
export const waitlistWhatsApp = z.string().regex(/^\+[1-9]\d{7,14}$/)

export const waitlistEntry = z.object({
  id,
  revision,
  status: waitlistStatus,
  email: z.string().min(3).max(254),
  whatsapp_number: waitlistWhatsApp,
  full_name: z.string().min(1),
  wellness_goal: z.string().min(1),
  created_at: timestamp,
  updated_at: timestamp.optional(),
  email_verified_at: timestamp.optional(),
  group_joined_at: timestamp.nullish(),
})

export const waitlistPage = z.object({
  items: z.array(waitlistEntry).max(waitlistPageSize),
  next_cursor: cursor.nullable(),
  can_admit: z.boolean().optional(),
})

export const waitlistListInput = z.strictObject({
  status: waitlistStatus.optional(),
  cursor: cursor.optional(),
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

export const waitlistCodeStepUp = z.object({
  step: z.enum(["password", "totp"]),
  flow_id: flowHandle,
})

export const waitlistStepUp = z.discriminatedUnion("step", [
  passkeyChallenge.extend({ step: z.literal("assert_passkey") }),
  waitlistCodeStepUp,
])

export const waitlistRequest = z.discriminatedUnion("action", [
  waitlistListInput.extend({ action: z.literal("list") }),
  waitlistPatchInput.extend({ action: z.literal("patch") }),
  z.strictObject({
    action: z.literal("start_delete"),
    id,
    method: z.enum(["passkey", "password_totp"]),
  }),
  z.strictObject({
    action: z.literal("confirm_delete"),
    id,
    revision,
    answer: z.union([
      signinCompletion,
      z.strictObject({
        step: z.literal("password"),
        flow_id: flowHandle,
        password: signinPassword,
      }),
    ]),
  }),
])

export const waitlistGrant = z.object({ grant: flowHandle })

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

const timezone = "Africa/Lagos"
const lagosDay = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "short",
  timeZone: timezone,
})

export function summarizeRetainedWaitlist(
  page: WaitlistPage | null,
  asOf: number
) {
  // A cursor means the first page is only a subset of the retained entries.
  if (page?.next_cursor !== null) return undefined

  const today = lagosDay.format(asOf)
  return {
    today: page.items.filter(
      (entry) => lagosDay.format(entry.created_at * 1000) === today
    ).length,
    total: page.items.length,
    joined: page.items.filter((entry) => entry.status === "joined_group")
      .length,
  }
}

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: timezone,
})
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: timezone,
})
const time = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: timezone,
})

export function formatWaitlistDate(seconds: number, full = false) {
  const instant = new Date(seconds * 1000)
  const date = (full ? fullDate : shortDate).format(instant)
  return `${date}, ${time.format(instant)}${full ? " WAT" : ""}`
}
