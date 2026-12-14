import type { z } from "zod"

import {
  userViewed,
  type UserRefusal,
  type UserRequest,
} from "@/lib/users-contract"

const unavailable = "Users are currently unavailable. Try again shortly."
const messages = {
  session_expired: "Your session expired. Sign in again to continue.",
  verification_required: "Enter your password and a code to continue.",
  incorrect_password: "That password didn't match.",
  incorrect_authenticator_code:
    "That code is incorrect or has already been used. Wait for a new one.",
  account_locked:
    "This account is suspended for 6 hours after 5 wrong passwords.",
  not_allowed: "You don't have access to do this.",
  not_found: "This account no longer exists.",
  account_kept: "This account's records are kept and cannot be deleted.",
  account_deceased:
    "This account is kept for someone who has died, and can't be changed.",
  account_suspended: "That account is suspended. Reactivate it first.",
  record_damaged:
    "This record is damaged, so it can't be changed. Ask engineering to fix it.",
  invitation_open:
    "They have not accepted their invitation. Cancel it or send it again.",
  invitation_ended: "Their invitation is no longer open. Send it again.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
} satisfies Record<UserRefusal, string>

export function usersMessage(code: string) {
  return Object.hasOwn(messages, code)
    ? messages[code as UserRefusal]
    : unavailable
}

class UserRequestError extends Error {}

export function usersIssue(error: unknown) {
  return error instanceof UserRequestError ? error.message : "unavailable"
}

export async function sendUserRequest<T>(
  input: UserRequest,
  schema: z.ZodType<T>,
  signal?: AbortSignal
) {
  const response = await fetch("/api/users", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal,
  })
  const data: unknown = await response.json()
  if (!response.ok) {
    const code =
      data && typeof data === "object" && "error" in data
        ? data.error
        : undefined
    throw new UserRequestError(typeof code === "string" ? code : "unavailable")
  }
  return schema.parse(data)
}

/** Notes that someone opened this account. The panel is shown whether or not it is saved. */
export function recordAccountView(id: string) {
  void sendUserRequest({ action: "view", id }, userViewed).catch(() => {})
}
