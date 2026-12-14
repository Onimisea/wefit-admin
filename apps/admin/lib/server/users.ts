import { BackendError, requestBackend } from "@workspace/api/server"

import {
  userPageSizes,
  userRefusals,
  usersPage,
  type UserAction,
  type UserListInput,
  type UserRequest,
} from "../users-contract"
import { bearer, reading } from "./admin-session"

const actionPaths = {
  sign_out: ["POST", "/sign-out"],
  suspend: ["POST", "/suspend"],
  reactivate: ["POST", "/reactivate"],
  reset_authenticator: ["POST", "/authenticator/reset"],
  give_staff_admin: ["POST", "/roles/staff-admin"],
  remove_staff_admin: ["DELETE", "/roles/staff-admin"],
  remove_super_admin: ["DELETE", "/roles/super-admin"],
  delete: ["DELETE", ""],
} as const satisfies Record<UserAction, readonly ["POST" | "DELETE", string]>

export async function getUsersPage(
  token: string,
  {
    search,
    status,
    role,
    joined_waitlist,
    sort,
    page,
    limit = userPageSizes[0],
    background,
  }: UserListInput = {},
  signal?: AbortSignal
) {
  const params = new URLSearchParams({ limit: String(limit) })
  for (const [key, value] of Object.entries({
    search,
    status,
    role,
    joined_waitlist,
    sort,
    page,
  })) {
    if (value !== undefined) params.set(key, String(value))
  }
  const { data } = await requestBackend(`/v1/users?${params}`, {
    headers: reading(token, background),
    signal,
    decode: (value) => usersPage.parse(value),
  })
  return data
}

export async function runUserRequest(
  token: string,
  input: UserRequest,
  signal: AbortSignal
) {
  if (input.action === "list") return getUsersPage(token, input, signal)
  if (input.action === "view") {
    await requestBackend(`/v1/users/${input.id}`, {
      headers: bearer(token),
      signal,
      decode: () => undefined,
    })
    return { viewed: true }
  }

  const headers = bearer(token)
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
  const [method, suffix] = actionPaths[input.action]
  const { status } = await requestBackend(`/v1/users/${input.id}${suffix}`, {
    method,
    headers,
    signal,
    decode: () => undefined,
  })
  if (status !== 204) throw new BackendError(502, "invalid_response")
  return { changed: true }
}

const refusals = new Set<string>(userRefusals)

export function usersError(error: unknown) {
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
