import { BackendError, requestBackend } from "@workspace/api/server"

import {
  defaultWaitlistPageSize,
  waitlistEntry,
  waitlistPage,
  type WaitlistListInput,
  type WaitlistRequest,
} from "../waitlist-contract"
import { bearer, reading } from "./admin-session"

export async function getWaitlistPage(
  token: string,
  input: WaitlistListInput = {},
  signal?: AbortSignal
) {
  const query = new URLSearchParams({
    limit: String(input.limit ?? defaultWaitlistPageSize),
  })
  if (input.status) query.set("status", input.status)
  if (input.search) query.set("search", input.search)
  if (input.sort) query.set("sort", input.sort)
  if (input.page) query.set("page", String(input.page))
  const { data } = await requestBackend(`/v1/waitlist?${query}`, {
    headers: reading(token, input.background),
    signal,
    decode: (value) => waitlistPage.parse(value),
  })
  return data
}

export async function runWaitlistRequest(
  token: string,
  input: WaitlistRequest,
  signal: AbortSignal
) {
  if (input.action === "list") return getWaitlistPage(token, input, signal)

  const entryPath = `/v1/waitlist/${input.id}` as const
  const headers = { ...bearer(token), "If-Match": `"${input.revision}"` }
  if (input.action === "patch") {
    const { data } = await requestBackend(entryPath, {
      method: "PATCH",
      headers,
      body: input.change,
      signal,
      decode: (value) => waitlistEntry.parse(value),
    })
    return data
  }

  await requestBackend("/v1/auth/verify", {
    method: "POST",
    headers: bearer(token),
    body: { password: input.password, code: input.code },
    signal,
    decode: () => undefined,
  })
  const { status } = await requestBackend(entryPath, {
    method: "DELETE",
    headers,
    signal,
    decode: () => undefined,
  })
  if (status !== 204) throw new BackendError(502, "invalid_response")
  return { deleted: true }
}

const knownErrors = new Set([
  "verification_required",
  "not_found",
  "incorrect_password",
  "incorrect_authenticator_code",
  "account_locked",
  "rate_limited",
  "invalid_request",
  "revision_conflict",
  "revision_required",
  "record_damaged",
])

export function waitlistError(error: unknown) {
  if (error instanceof BackendError) {
    if (error.code && knownErrors.has(error.code))
      return {
        code: error.code,
        status: error.status,
        retryAfter: error.retryAfter,
      }
    if (error.status === 401) return { code: "session_expired", status: 401 }
    if (error.status === 403) return { code: "forbidden", status: 403 }
  }
  return { code: "unavailable", status: 503 }
}
