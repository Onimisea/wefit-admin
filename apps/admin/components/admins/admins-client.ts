import type { z } from "zod"

import { usersMessage } from "@/components/users/users-client"
import {
  adminRefusals,
  type AdminRefusal,
  type AdminRequest,
} from "@/lib/admins-contract"

const own: Partial<Record<AdminRefusal, string>> = {
  email_has_account: "That email already has an account.",
  invitation_accepted:
    "That invitation was already accepted. Remove the staff role instead.",
  invalid_request: "Check the information you entered and try again.",
}

export function adminsMessage(code: string) {
  if (Object.hasOwn(own, code)) return own[code as AdminRefusal]!
  return (adminRefusals as readonly string[]).includes(code)
    ? usersMessage(code)
    : "This is currently unavailable. Try again shortly."
}

class AdminRequestError extends Error {}

export function adminsIssue(error: unknown) {
  return error instanceof AdminRequestError ? error.message : "unavailable"
}

export async function sendAdminRequest<T>(
  input: AdminRequest,
  schema: z.ZodType<T>,
  signal?: AbortSignal
) {
  const response = await fetch("/api/admins", {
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
    throw new AdminRequestError(typeof code === "string" ? code : "unavailable")
  }
  return schema.parse(data)
}
