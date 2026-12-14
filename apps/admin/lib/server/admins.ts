import { BackendError, requestBackend } from "@workspace/api/server"

import {
  adminRefusals,
  auditPage,
  invitation,
  invitationsPage,
  type AdminRequest,
} from "../admins-contract"
import { userPageSizes } from "../users-contract"
import { bearer, reading } from "./admin-session"

const refusals = new Set<string>(adminRefusals)

export function adminError(error: unknown) {
  if (error instanceof BackendError) {
    if (error.code && refusals.has(error.code))
      return {
        code: error.code,
        status: error.status,
        retryAfter: error.retryAfter,
      }
    if (error.status === 401) return { code: "session_expired", status: 401 }
    if (error.status === 403) return { code: "not_allowed", status: 403 }
  }
  return { code: "unavailable", status: 503 }
}

export async function runAdminRequest(
  token: string,
  input: AdminRequest,
  signal: AbortSignal
) {
  const headers = bearer(token)
  if (input.action === "invitations" || input.action === "audit") {
    const { action, limit = userPageSizes[0], background, ...filters } = input
    const params = new URLSearchParams({ limit: String(limit) })
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined) params.set(key, String(value))
    }
    const list =
      action === "audit"
        ? { path: "/v1/audit" as const, shape: auditPage }
        : { path: "/v1/staff-invitations" as const, shape: invitationsPage }
    const { data } = await requestBackend<unknown>(`${list.path}?${params}`, {
      headers: reading(token, background),
      signal,
      decode: (value) => list.shape.parse(value),
    })
    return data
  }

  if (input.proof) {
    const { status } = await requestBackend("/v1/auth/verify", {
      method: "POST",
      headers,
      body: input.proof,
      signal,
      decode: () => undefined,
    })
    if (status !== 204) throw new BackendError(502, "invalid_response")
  }
  if (input.action === "invite") {
    const { data } = await requestBackend("/v1/staff-invitations", {
      method: "POST",
      headers,
      body: { email: input.email },
      signal,
      decode: (value) => invitation.parse(value),
    })
    return data
  }

  const { status } = await requestBackend(`/v1/staff-invitations/${input.id}`, {
    method: "DELETE",
    headers,
    signal,
    decode: () => undefined,
  })
  if (status !== 204) throw new BackendError(502, "invalid_response")
  return { changed: true }
}
