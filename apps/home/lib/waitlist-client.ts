import { toast } from "react-toastify"
import type { ZodType, infer as Infer } from "zod"

import {
  codeForm,
  detailsForm,
  duplicateMessage,
  emailChallenge,
  emailProof,
  waitlistReceipt,
} from "./waitlist-contract"

export type CodeValues = Infer<typeof codeForm>
export type DetailsValues = Infer<typeof detailsForm>

class WaitlistResponseError extends Error {
  constructor(
    public status: number,
    public retryAfter: number
  ) {
    super("Waitlist request failed")
  }
}

async function post<T>(
  path: "/api/waitlist/email" | "/api/waitlist/email/verify" | "/api/waitlist",
  body: object,
  schema: ZodType<T>
) {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "omit",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(12_000),
    body: JSON.stringify(body),
  })
  if (!response.ok)
    throw new WaitlistResponseError(
      response.status,
      Number(response.headers.get("Retry-After"))
    )
  return schema.parse(await response.json())
}

export function confirmWaitlistEmail(email: string, challengeId?: string) {
  return post(
    "/api/waitlist/email",
    { email, challenge_id: challengeId },
    emailChallenge
  )
}

export function verifyWaitlistCode(challengeId: string, code: string) {
  return post(
    "/api/waitlist/email/verify",
    { challenge_id: challengeId, code },
    emailProof
  )
}

export function submitWaitlistDetails(token: string, details: DetailsValues) {
  return post(
    "/api/waitlist",
    { ...details, email_verification_token: token },
    waitlistReceipt(details.full_name)
  )
}

export function waitlistErrorMessage(
  error: unknown,
  rejected: string,
  invalid: string
) {
  if (error instanceof WaitlistResponseError) {
    if (error.status === 400) return rejected
    if (error.status === 409) return duplicateMessage
    if (error.status === 422) return invalid
    if (error.status === 429) {
      const seconds = error.retryAfter
      return seconds > 0
        ? `Too many attempts. Try again in ${Math.ceil(seconds / 60)} minute(s).`
        : "Too many attempts. Please wait before trying again."
    }
  }
  return "We couldn’t complete your request. Please try again."
}

export function notifyWaitlistError(
  error: unknown,
  rejected: string,
  invalid: string
) {
  const message = waitlistErrorMessage(error, rejected, invalid)
  if (message === duplicateMessage) toast.success(message, { role: "status" })
  else toast.error(message)
}
