import { z } from "zod"

import type { ReauthenticationRequest } from "./reauthentication-contract"

const refusal = z.object({ error: z.string() })
const errors: Record<string, string> = {
  session_expired: "Your session ended. Sign out to return to sign-in.",
  reauthentication_required:
    "Sign out and sign in again before setting up an authenticator.",
  forbidden: "This account no longer has staff access.",
  authentication_forbidden: "This account no longer has staff access.",
  authentication_conflict:
    "Setup has already been completed. Refresh your profile to check.",
  authentication_rejected: "Your passkey could not be verified. Try again.",
  incorrect_code:
    "This code didn’t work. Wait for the next code in your authenticator app and try again.",
  incorrect_password: "That password didn’t match. Try again.",
  passkey_not_verified: "Your passkey could not be verified. Try again.",
  sign_in_expired: "The passkey prompt expired. Try again.",
  rate_limited: "Too many attempts. Wait before trying again.",
}

export async function requestReauthentication<T>(
  input: ReauthenticationRequest,
  result: z.ZodType<T>,
  signal?: AbortSignal
) {
  const response = await fetch("/api/reauthenticate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
    redirect: "error",
    signal: signal
      ? AbortSignal.any([signal, AbortSignal.timeout(15_000)])
      : AbortSignal.timeout(15_000),
  })
  const body: unknown = await response.json()
  if (!response.ok) {
    const issue = refusal.safeParse(body)
    throw new ReauthenticationError(response.status, issue.data?.error)
  }
  return result.parse(body)
}

class ReauthenticationError extends Error {
  constructor(
    readonly status: number,
    code?: string
  ) {
    super(
      (code && errors[code]) ||
        "Verification is currently unavailable. Try again."
    )
  }
}

export function canRetryMethodDiscovery(error: unknown) {
  return !(error instanceof ReauthenticationError) || error.status >= 500
}

export function reauthenticationMessage(error: unknown) {
  return error instanceof ReauthenticationError
    ? error.message
    : "Verification is currently unavailable. Try again."
}
