import { BackendError, requestBackend } from "@workspace/api/server"
import { NextResponse } from "next/server"
import { z } from "zod"

import { flowHandle } from "../signin-contract"
import type { AdminAccess } from "./auth-guard"
import { json } from "./signin-http"

export const adminSessionCookie = "__Host-wefit_admin"

export function dashboardHeaders() {
  const key = process.env.WEFIT_DASHBOARD_KEY
  if (key) return { "X-WeFit-Dashboard-Key": key }
}

export const webSession = z.object({
  web_session: flowHandle,
  expires_at: z.int().positive(),
  idle_expires_at: z.int().positive(),
})

const staffContext = z.object({ staff: z.boolean() })

export async function verifyAdminSession(handle: string): Promise<AdminAccess> {
  const headers = dashboardHeaders()
  if (!headers) return "session_unavailable"
  if (!flowHandle.safeParse(handle).success) return "session_expired"

  try {
    // Core must expose this web-session check and resolve staff access on each request.
    const { data } = await requestBackend("/v1/auth/web-session", {
      headers: { ...headers, Authorization: "WebSession " + handle },
      decode: (value) => staffContext.parse(value),
    })
    return data.staff ? "staff" : "forbidden"
  } catch (error) {
    if (error instanceof BackendError) {
      if (error.status === 401) return "session_expired"
      if (error.status === 403) return "forbidden"
    }
    return "session_unavailable"
  }
}

export async function completeAdminSession(data: z.infer<typeof webSession>) {
  const maxAge = data.expires_at - Math.floor(Date.now() / 1000)
  if (maxAge <= 0) return json({ error: "rejected" }, 401)

  const access = await verifyAdminSession(data.web_session)
  if (access === "forbidden") return json({ error: "no_staff_access" }, 403)
  if (access === "session_expired") return json({ error: "rejected" }, 401)
  if (access === "session_unavailable")
    return json({ error: "unavailable" }, 503)

  const response = NextResponse.json(
    { result: "authenticated" },
    { headers: { "Cache-Control": "no-store" } }
  )
  response.cookies.set(adminSessionCookie, data.web_session, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge,
  })
  return response
}
