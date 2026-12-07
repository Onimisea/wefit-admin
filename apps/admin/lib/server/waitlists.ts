import { BackendError, requestBackend } from "@workspace/api/server"
import { z } from "zod"

import {
  waitlistEntry,
  waitlistGrant,
  waitlistPage,
  waitlistPageSize,
  waitlistStepUp,
  type WaitlistListInput,
  type WaitlistRequest,
} from "../waitlist-contract"
import { dashboardHeaders } from "./admin-session"

export type WaitlistPermissions = {
  admit: boolean | null
  manage: boolean
  delete: boolean
}

function staffHeaders(handle: string) {
  const headers = dashboardHeaders()
  if (!headers) throw new BackendError(503, "configuration")
  return { ...headers, Authorization: "WebSession " + handle }
}

export async function getWaitlistPage(
  handle: string,
  input: WaitlistListInput = {},
  signal?: AbortSignal
) {
  const query = new URLSearchParams({ limit: String(waitlistPageSize) })
  if (input.status) query.set("status", input.status)
  if (input.cursor) query.set("cursor", input.cursor)
  const { data } = await requestBackend(`/v1/waitlist?${query}`, {
    headers: staffHeaders(handle),
    signal,
    decode: (value) => waitlistPage.parse(value),
  })
  return data
}

const staffContext = z.object({
  permissions: z.array(z.string()),
})

export async function getWaitlistPermissions(
  handle: string,
  userId?: string,
  verifiedSuperAdmin = false
) {
  const unavailable = { admit: null, manage: false, delete: false }
  if (!userId) return unavailable

  try {
    const { data } = await requestBackend(`/v1/staff/${userId}`, {
      headers: staffHeaders(handle),
      decode: (value) => staffContext.parse(value),
    })
    const permissions = new Set(data.permissions)
    return {
      admit: permissions.has("waitlist.admit"),
      manage: permissions.has("waitlist.manage"),
      delete: permissions.has("waitlist.delete"),
    } satisfies WaitlistPermissions
  } catch (error) {
    const denied =
      error instanceof BackendError && [401, 403].includes(error.status)
    return {
      ...unavailable,
      admit: denied ? false : verifiedSuperAdmin || null,
    } satisfies WaitlistPermissions
  }
}

export async function runWaitlistRequest(
  handle: string,
  input: WaitlistRequest,
  signal: AbortSignal
) {
  if (input.action === "list") return getWaitlistPage(handle, input, signal)

  const headers = staffHeaders(handle)
  const entryPath = `/v1/waitlist/${input.id}` as const
  if (input.action === "patch") {
    const { data } = await requestBackend(entryPath, {
      method: "PATCH",
      headers: { ...headers, "If-Match": `"${input.revision}"` },
      body: input.change,
      signal,
      decode: (value) => waitlistEntry.parse(value),
    })
    return data
  }

  if (input.action === "start_delete") {
    const { data } = await requestBackend("/v1/auth/stepup", {
      method: "POST",
      headers,
      body: {
        method: input.method,
        operation: { action: "delete_waitlist_entry", entry_id: input.id },
      },
      signal,
      decode: (value) => waitlistStepUp.parse(value),
    })
    return data
  }

  const { data } = await requestBackend("/v1/auth/stepup/complete", {
    method: "POST",
    headers,
    body: input.answer,
    signal,
    decode: (value) => z.union([waitlistGrant, waitlistStepUp]).parse(value),
  })
  if (!("grant" in data)) return data

  const { status } = await requestBackend(entryPath, {
    method: "DELETE",
    headers: {
      ...headers,
      "If-Match": `"${input.revision}"`,
      "X-WeFit-Action-Grant": data.grant,
    },
    signal,
    decode: () => undefined,
  })
  if (status !== 204) throw new BackendError(502, "invalid_response")
  return { deleted: true }
}

const knownErrors = new Set([
  "session_expired",
  "reauthentication_required",
  "forbidden",
  "not_found",
  "incorrect_password",
  "incorrect_code",
  "passkey_not_verified",
  "sign_in_expired",
  "rate_limited",
  "invalid_request",
  "revision_conflict",
  "revision_required",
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
