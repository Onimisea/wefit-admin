import type { z } from "zod"

import type { WaitlistRequest } from "@/lib/waitlist-contract"

export class WaitlistRequestError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

export async function sendWaitlistRequest<T>(
  input: WaitlistRequest,
  schema: z.ZodType<T>,
  signal?: AbortSignal
) {
  const response = await fetch("/api/waitlists", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  })
  const body: unknown = await response.json()
  if (!response.ok) {
    const code =
      body && typeof body === "object" && "error" in body
        ? body.error
        : undefined
    throw new WaitlistRequestError(
      typeof code === "string" ? code : "unavailable"
    )
  }
  return schema.parse(body)
}

const unavailable = "The waitlist is currently unavailable. Try again shortly."
const messages: Record<string, string> = {
  forbidden: "You don’t have access to this waitlist operation.",
  verification_required: "Enter your password and a code to continue.",
  session_expired: "Your session expired. Sign in again to continue.",
  not_found: "This entry is no longer available.",
  incorrect_password: "That password didn’t match.",
  incorrect_authenticator_code:
    "That code is incorrect or has already been used. Wait for a new one.",
  account_locked:
    "This account is suspended for 6 hours after 5 wrong passwords.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  invalid_request: "Check the information you entered and try again.",
  revision_conflict:
    "This entry changed. Review the refreshed details before trying again.",
  revision_required: "Review the refreshed entry before trying again.",
  record_damaged:
    "This record is damaged, so it can’t be changed. Ask engineering to fix it.",
  unavailable,
}

export function waitlistIssue(error: unknown) {
  return error instanceof WaitlistRequestError ? error.code : "unavailable"
}

export function waitlistMessage(code: string) {
  return messages[code] ?? unavailable
}
