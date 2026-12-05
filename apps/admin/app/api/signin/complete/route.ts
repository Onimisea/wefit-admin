import { requestBackend } from "@workspace/api/server"
import { NextResponse } from "next/server"

import { passkeyCompletion } from "@/lib/signin-contract"
import {
  adminSessionCookie,
  dashboardHeaders,
  verifyAdminSession,
  webSession,
} from "@/lib/server/admin-session"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 64 * 1024)
  if (body instanceof Response) return body
  const input = passkeyCompletion.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const headers = dashboardHeaders()
  if (!headers) return json({ error: "unavailable" }, 503)

  try {
    const { data } = await requestBackend("/v1/auth/signin/complete", {
      method: "POST",
      headers,
      body: { ...input.data, client: "web" },
      signal: request.signal,
      decode: (value) => webSession.parse(value),
    })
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
  } catch (error) {
    return signinBackendError(error)
  }
}
