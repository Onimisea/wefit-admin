import type { z } from "zod"

import type { AccountRefusal, AccountRequest } from "@/lib/account-contract"

const messages: Record<AccountRefusal, string> = {
  session_expired: "Your session expired. Sign in again to continue.",
  not_allowed: "You don't have access to do this.",
  verification_required: "Enter your password and a code to continue.",
  incorrect_password: "That password didn't match.",
  incorrect_authenticator_code:
    "That code is incorrect or has already been used. Wait for a new one.",
  incorrect_code: "That code is incorrect or has expired.",
  step_expired: "This step has expired. Close this and start again.",
  setup_required: "That setup was replaced. Close this and start again.",
  weak_password:
    "Use 8 to 64 characters with an uppercase letter, a lowercase letter, a number and a symbol.",
  leaked_password:
    "That password has appeared in a data breach elsewhere. Choose a different one.",
  password_check_unavailable:
    "We couldn't check that password just now. Try again in a moment.",
  email_unchanged: "That is already your email address.",
  email_in_use: "That email address is already in use. Choose a different one.",
  account_locked:
    "This account is suspended for 6 hours after 5 wrong passwords.",
  rate_limited: "Too many attempts. Wait a moment and try again.",
  invalid_request: "Check the information you entered and try again.",
}

export function accountMessage(code: string) {
  return Object.hasOwn(messages, code)
    ? messages[code as AccountRefusal]
    : "Account settings are currently unavailable. Try again shortly."
}

class AccountRequestError extends Error {}

export function accountIssue(error: unknown) {
  return error instanceof AccountRequestError ? error.message : "unavailable"
}

export async function sendAccountRequest<T>(
  input: AccountRequest,
  schema: z.ZodType<T>
) {
  const response = await fetch("/api/account", {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  })
  const data: unknown = await response.json()
  if (!response.ok) {
    const code =
      data && typeof data === "object" && "error" in data
        ? data.error
        : undefined
    throw new AccountRequestError(
      typeof code === "string" ? code : "unavailable"
    )
  }
  return schema.parse(data)
}
