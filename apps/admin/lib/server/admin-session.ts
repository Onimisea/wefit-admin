import { BackendError, requestBackend } from "@workspace/api/server"
import { z } from "zod"

import type { AdminAccess } from "./auth-guard"

export const adminSessionCookie = "__Host-wefit_admin"
// A staff session lasts 12 hours at most. The API ends it sooner when unused.
const sessionSeconds = 12 * 60 * 60

export const sessionToken = z.string().regex(/^[A-Za-z0-9_-]{43}$/)

export function bearer(token: string) {
  return { Authorization: "Bearer " + token }
}

/** For a read. `own` marks one the portal makes for itself: the API records no view of it. */
export function reading(token: string, own?: boolean) {
  return { ...bearer(token), ...(own && { "X-Background-Read": "1" }) }
}

const me = z.object({
  id: z.uuid(),
  email: z.string().min(1),
  status: z.string(),
  created_at: z.iso.datetime({ offset: true }),
  roles: z.array(z.string()),
  permissions: z.array(z.string()),
})

export async function getMe(token: string) {
  const { data } = await requestBackend("/v1/me", {
    headers: bearer(token),
    decode: (value) => me.parse(value),
  })
  return data
}

export function isStaff(roles: string[]) {
  return roles.includes("super_admin") || roles.includes("staff_admin")
}

export async function verifyAdminSession(token: string): Promise<AdminAccess> {
  if (!sessionToken.safeParse(token).success) return "session_expired"

  try {
    return isStaff((await getMe(token)).roles) ? "staff" : "forbidden"
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.status === 401) return "session_expired"
      if (error.status === 403) return "forbidden"
    }
    return "session_unavailable"
  }
}

export function endSession(token: string, signal?: AbortSignal) {
  return requestBackend("/v1/auth/signout", {
    method: "POST",
    headers: bearer(token),
    signal,
    decode: () => undefined,
  })
}

/** Sets the session cookie for a staff member. Anyone else's session is ended at once. */
export async function completeAdminSession(
  token: string,
  extra: { backup_codes?: string[] } = {}
) {
  const headers = new Headers({ "Cache-Control": "no-store" })
  const access = await verifyAdminSession(token)
  if (access === "session_unavailable")
    return Response.json({ error: "unavailable" }, { status: 503, headers })
  if (access !== "staff") {
    await endSession(token).catch(() => {})
    // Backup codes are shown only once, so they are still handed over.
    return extra.backup_codes
      ? Response.json({ result: "no_staff_access", ...extra }, { headers })
      : Response.json({ error: "no_staff_access" }, { status: 403, headers })
  }

  headers.set(
    "Set-Cookie",
    `${adminSessionCookie}=${token}; Path=/; Max-Age=${sessionSeconds}; HttpOnly; Secure; SameSite=Strict`
  )
  return Response.json({ result: "authenticated", ...extra }, { headers })
}
