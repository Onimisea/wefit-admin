export const adminTimeZone = "Africa/Lagos"

const date = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  weekday: "long",
  year: "numeric",
  timeZone: adminTimeZone,
})
const time = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hourCycle: "h12",
  timeZone: adminTimeZone,
})
const dayOrdinal = new Intl.PluralRules("en", { type: "ordinal" })
const ordinalSuffix: Record<Intl.LDMLPluralRule, string> = {
  zero: "th",
  one: "st",
  two: "nd",
  few: "rd",
  many: "th",
  other: "th",
}

export function formatAdminDate(timestamp: number) {
  const { day, weekday, year } = Object.fromEntries(
    date.formatToParts(timestamp).map(({ type, value }) => [type, value])
  )
  const suffix = ordinalSuffix[dayOrdinal.select(Number(day))]
  return `${day}${suffix}, ${weekday}, ${year}`
}

export function formatAdminTime(timestamp: number) {
  return time.format(timestamp).replace(/\s+/g, " ").toLowerCase()
}

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: adminTimeZone,
})

/** A date alone, such as "13 Nov, 2026". */
export function formatAdminDay(timestamp: number) {
  const {
    day: date,
    month,
    year,
  } = Object.fromEntries(
    day.formatToParts(timestamp).map(({ type, value }) => [type, value])
  )
  return `${date} ${month}, ${year}`
}
