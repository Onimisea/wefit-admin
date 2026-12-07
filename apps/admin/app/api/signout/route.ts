import { BackendError, requestBackend } from "@workspace/api/server"
import { NextResponse, type NextRequest } from "next/server"

import {
  adminSessionCookie,
  dashboardHeaders,
} from "@/lib/server/admin-session"
import { json } from "@/lib/server/signin-http"
import { flowHandle } from "@/lib/signin-contract"

function clearAdminSession(response: NextResponse) {
  response.cookies.set(adminSessionCookie, "", {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  })
  return response
}

export async function POST(request: NextRequest) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "forbidden" }, 403)

  const handle = flowHandle.safeParse(
    request.cookies.get(adminSessionCookie)?.value
  )
  if (!handle.success)
    return clearAdminSession(
      NextResponse.json(
        { error: "session_expired" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      )
    )

  const headers = dashboardHeaders()
  if (!headers) return json({ error: "unavailable" }, 503)

  const revoked = await requestBackend("/v1/auth/web-session/signout", {
    method: "POST",
    headers: { ...headers, Authorization: "WebSession " + handle.data },
    signal: request.signal,
    decode: () => undefined,
  }).then(
    ({ status }) => status === 204,
    (error: unknown) =>
      error instanceof BackendError &&
      error.status === 401 &&
      error.code === "session_expired"
  )
  if (!revoked) return json({ error: "unavailable" }, 503)

  return clearAdminSession(
    new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    })
  )
}
