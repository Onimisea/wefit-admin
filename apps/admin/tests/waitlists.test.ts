import assert from "node:assert/strict"
import { test } from "node:test"

import {
  formatWaitlistDate,
  matchesWaitlistContact,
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

test("waitlist contact matching is exact, with email case and international formatting normalized", () => {
  const entry = { email: "ada@example.com", whatsapp_number: "+2348012340182" }
  assert.equal(matchesWaitlistContact(entry, " ADA@example.com "), true)
  assert.equal(matchesWaitlistContact(entry, "+234 801-234-0182"), true)
  assert.equal(matchesWaitlistContact(entry, "8012340182"), false)
  assert.equal(matchesWaitlistContact(entry, "ada@example"), false)
})

test("waitlist dates roll over at midnight in Lagos", () => {
  const time = Date.parse("2026-12-04T23:27:00Z") / 1000
  assert.equal(formatWaitlistDate(time), "5 Dec, 00:27")
  assert.equal(formatWaitlistDate(time, true), "5 Dec 2026, 00:27 WAT")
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
