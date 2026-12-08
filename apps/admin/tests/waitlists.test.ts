import assert from "node:assert/strict"
import { test } from "node:test"

import {
  formatWaitlistDate,
  matchesWaitlistEntry,
  waitlistListInput,
  waitlistPatchInput,
  waitlistStatus,
} from "../lib/waitlist-contract"

test("waitlist uses verified statuses, safe revisions and bounded cursors", () => {
  assert.equal(waitlistStatus.safeParse("confirmed").success, true)
  assert.equal(waitlistStatus.safeParse("joined_group").success, true)
  assert.equal(waitlistStatus.safeParse("all").success, false)
  assert.equal(
    waitlistListInput.safeParse({ cursor: "x".repeat(2049) }).success,
    false
  )
  const id = "019a0313-2953-7000-8000-000000000001"
  assert.equal(
    waitlistPatchInput.safeParse({
      id,
      revision: 1,
      change: { status: "joined_group" },
    }).success,
    true
  )
  assert.equal(
    waitlistPatchInput.safeParse({
      id,
      revision: 0,
      change: { status: "joined_group" },
    }).success,
    false
  )
  assert.equal(
    waitlistPatchInput.safeParse({
      id,
      revision: 1,
      change: { email: "test@example.com" },
    }).success,
    false
  )
})

test("waitlist search matches parts of names, WhatsApp numbers, wellness goals, and statuses", () => {
  const entry = {
    full_name: "Adebayo Ajayi",
    whatsapp_number: "+2348012340182",
    wellness_goal: "Make time for daily walks",
    status: "confirmed",
  } as const
  for (const search of [
    " BAyo Aj ",
    " 801-234 ",
    "DAILY walk",
    "WAITING",
    "firmed",
  ])
    assert.equal(matchesWaitlistEntry(entry, search), true, search)
  assert.equal(
    matchesWaitlistEntry({ ...entry, status: "joined_group" }, "joined group"),
    true
  )
  for (const search of ["", "   ", "-", "0000", "unknown"])
    assert.equal(matchesWaitlistEntry(entry, search), false, search)
})

test("waitlist dates roll over at midnight in Lagos", () => {
  const time = Date.parse("2026-12-04T23:27:00Z") / 1000
  assert.equal(formatWaitlistDate(time), "5th, Saturday, 2026, 12:27 am")
  assert.equal(
    formatWaitlistDate(time, true),
    "5th, Saturday, 2026, 12:27 am WAT"
  )
})

test("waitlist dates use ordinal days and 12-hour time", () => {
  for (const [day, ordinal, weekday] of [
    [1, "1st", "Thursday"],
    [2, "2nd", "Friday"],
    [3, "3rd", "Saturday"],
    [11, "11th", "Sunday"],
    [12, "12th", "Monday"],
    [13, "13th", "Tuesday"],
    [21, "21st", "Wednesday"],
    [22, "22nd", "Thursday"],
    [23, "23rd", "Friday"],
  ] as const) {
    const seconds = Date.UTC(2026, 0, day, 11) / 1000
    assert.equal(
      formatWaitlistDate(seconds),
      `${ordinal}, ${weekday}, 2026, 12:00 pm`
    )
  }
})

test("waitlist changes permit updating one field without resubmitting legacy names", () => {
  const id = "019a0313-2953-7000-8000-000000000001"
  assert.equal(
    waitlistPatchInput.safeParse({
      id,
      revision: 2,
      change: { wellness_goal: "Stay active" },
    }).success,
    true
  )
  assert.equal(
    waitlistPatchInput.safeParse({
      id,
      revision: 2,
      change: { full_name: "Ada Ajayi" },
    }).success,
    true
  )
  assert.equal(
    waitlistPatchInput.safeParse({ id, revision: 2, change: {} }).success,
    false
  )
})
