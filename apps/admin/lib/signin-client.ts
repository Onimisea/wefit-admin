import type { z } from "zod"

import {
  authenticatedSignin,
  resetDone,
  resetStarted,
  signinStep,
  type SigninCompletion,
  type SigninRequest,
} from "./signin-contract"

const unavailable = "Admin signin is currently unavailable."
export const noStaffAccess = "This account has no staff access."

// Sign-in refusals the API names, and what to tell the person instead of "unavailable".
const refusalMessages: Record<string, string> = {
  account_not_found:
    "No account uses this email. Ask a super admin for an invitation.",
  incorrect_password: "That password is incorrect. Try again.",
  account_locked:
    "This account is suspended for 6 hours after 5 wrong passwords. Try again later.",
  account_unavailable:
    "This account can't sign in right now. Contact a super admin.",
  invitation_expired:
    "Your invitation has expired. Ask a super admin to send a new one.",
  recovery_in_progress:
    "Account recovery is in progress for this account. Contact a super admin.",
  step_expired: "This sign-in expired. Start again.",
  incorrect_authenticator_code:
    "That code is incorrect or has already been used. Wait for a new one and try again.",
  incorrect_code: "That code is incorrect. Try again.",
  weak_password:
    "Use 8 to 64 characters with an uppercase letter, a lowercase letter, a number and a symbol.",
  leaked_password:
    "That password has appeared in a data breach elsewhere. Choose a different one.",
  password_unchanged: "Choose a password different from the temporary one.",
  password_check_unavailable:
    "We couldn't check that password just now. Try again in a moment.",
  already_set_up:
    "Your authenticator is already set up. Sign in with its code.",
  setup_required:
    "Set up your authenticator app first. Sign in again to start.",
  no_staff_access: noStaffAccess,
}

export class SigninResponseError extends Error {
  constructor(
    public status: number,
    public retryAfter: number,
    // Only a code this form has a message for; anything else is dropped.
    public code?: string
  ) {
    super("Signin request failed")
  }
}

async function refusalCode(response: Response) {
  const body: unknown = await response.json().catch(() => undefined)
  const code =
    body && typeof body === "object"
      ? (body as { error?: unknown }).error
      : undefined
  return typeof code === "string" && Object.hasOwn(refusalMessages, code)
    ? code
    : undefined
}

async function post(path: string, body: unknown) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify(body),
  })
  if (!response.ok)
    throw new SigninResponseError(
      response.status,
      Number(response.headers.get("Retry-After")),
      await refusalCode(response)
    )
  return response.json() as Promise<unknown>
}

export async function startSignin(body: SigninRequest) {
  return signinStep.parse(await post("/api/signin", body))
}

export async function completeSignin<T>(
  body: SigninCompletion,
  reply: z.ZodType<T>
) {
  return reply.parse(await post("/api/signin/complete", body))
}

export function finishSignin(body: SigninCompletion) {
  return completeSignin(body, authenticatedSignin)
}

export function changePassword(stepToken: string, password: string) {
  return completeSignin(
    { step: "password", step_token: stepToken, password },
    signinStep
  )
}

export function forgotPassword(email: string) {
  return completeSignin({ step: "forgot", email }, resetStarted)
}

export function resetPassword(
  step_token: string,
  code: string,
  password: string
) {
  return completeSignin(
    { step: "reset", step_token, code, password },
    resetDone
  )
}

/** The step is over: the person has to start again with their password. */
export function signinEnded(error: unknown) {
  return (
    error instanceof SigninResponseError &&
    [
      "step_expired",
      "account_locked",
      "already_set_up",
      "setup_required",
    ].includes(error.code ?? "")
  )
}

export function signinErrorMessage(error: unknown) {
  if (error instanceof SigninResponseError) {
    const refusal = error.code && refusalMessages[error.code]
    if (refusal) return refusal
    if (error.status === 422) return "Check what you entered and try again."
    if (error.status === 429) {
      const seconds = error.retryAfter
      return seconds > 0
        ? `Too many attempts. Try again in ${seconds} seconds.`
        : "Too many attempts. Please wait before trying again."
    }
  }
  return unavailable
}
