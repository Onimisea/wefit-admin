import { adminTimeZone, formatAdminDate, formatAdminTime } from "./admin-date"
import type { AuditRange } from "./admins-contract"

export function formatAdminDateTime(value: string | number) {
  const at = typeof value === "string" ? Date.parse(value) : value
  return `${formatAdminDate(at)}, ${formatAdminTime(at)}`
}

// A temporary password works for 48 hours from the last time it was sent, which is the only
// trace of that time: sending again does not change when the invitation was made.
export function invitationSentAt(expires_at: string) {
  return Date.parse(expires_at) - 48 * 60 * 60 * 1000
}

const lagosKey = new Intl.DateTimeFormat("en-CA", { timeZone: adminTimeZone })
const day = 24 * 60 * 60 * 1000

/** The start of a period in Lagos, or nothing for all of it. */
export function sinceFor(range: AuditRange, now: number) {
  if (range === "all") return undefined
  const today = lagosKey.format(now)
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()
  const back = { today: 0, week: (weekday + 6) % 7, month: 29 }[range]
  return new Date(
    Date.parse(`${today}T00:00:00+01:00`) - back * day
  ).toISOString()
}
