import type { z } from "zod"

import type { WaitlistRequest } from "@/lib/waitlist-contract"

export class WaitlistRequestError extends Error {
  constructor(readonly code: string) {
    super(code)
  }
}

export async function sendWaitlistRequest<T>(
  input: WaitlistRequest,
  schema: z.ZodType<T>
) {
  const response = await fetch("/api/waitlists", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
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
  reauthentication_required:
    "Verify your identity to continue using the waitlist.",
  session_expired: "Your session expired. Sign in again to continue.",
  not_found: "This entry is no longer available.",
  incorrect_password: "That password didn’t match.",
  incorrect_code: "That authenticator code didn’t match.",
  passkey_not_verified: "The passkey couldn’t be verified.",
  sign_in_expired: "Verification expired. Close this dialog and start again.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  invalid_request: "Check the information you entered and try again.",
  revision_conflict:
    "This entry changed. Review the refreshed details before trying again.",
  revision_required: "Review the refreshed entry before trying again.",
  unavailable,
}

export function waitlistIssue(error: unknown) {
  return error instanceof WaitlistRequestError ? error.code : "unavailable"
}

export function waitlistMessage(code: string) {
  return messages[code] ?? unavailable
}
