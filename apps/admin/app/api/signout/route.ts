import { BackendError } from "@workspace/api/server"
import { NextResponse, type NextRequest } from "next/server"

import {
  adminSessionCookie,
  endSession,
  sessionToken,
} from "@/lib/server/admin-session"
import { json } from "@/lib/server/signin-http"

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

  const token = sessionToken.safeParse(
    request.cookies.get(adminSessionCookie)?.value
  )
  if (!token.success)
    return clearAdminSession(
      NextResponse.json(
        { error: "session_expired" },
        { status: 401, headers: { "Cache-Control": "no-store" } }
      )
    )

  const revoked = await endSession(token.data, request.signal).then(
    ({ status }) => status === 204,
    // Already over.
    (error: unknown) => error instanceof BackendError && error.status === 401
  )
  if (!revoked) return json({ error: "unavailable" }, 503)

  return clearAdminSession(
    new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    })
  )
}
