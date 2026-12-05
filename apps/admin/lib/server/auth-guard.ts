import { NextResponse, type NextRequest } from "next/server"

const headers = { "Cache-Control": "no-store" }
const statusByError = {
  session_expired: 401,
  forbidden: 403,
  session_unavailable: 503,
} as const

export type AdminAccess = "staff" | keyof typeof statusByError
type VerifyAdminSession = (handle: string) => Promise<AdminAccess>

async function getAdminAccess(
  handle: string | undefined,
  verifySession: VerifyAdminSession
): Promise<AdminAccess> {
  if (!handle) return "session_expired"

  try {
    return await verifySession(handle)
  } catch {
    return "session_unavailable"
  }
}

export async function guardAdminRequest(
  request: NextRequest,
  verifySession: VerifyAdminSession
) {
  const handle = request.cookies.get("__Host-wefit_admin")?.value
  const access = await getAdminAccess(handle, verifySession)

  if (access === "staff") return NextResponse.next({ headers })

  const path = request.nextUrl.pathname
  const isApiRequest = path === "/api" || path.startsWith("/api/")
  if (isApiRequest) {
    return NextResponse.json(
      { error: access },
      { status: statusByError[access], headers }
    )
  }

  if (access === "session_expired") {
    return NextResponse.redirect(new URL("/signin", request.url), {
      status: 303,
      headers,
    })
  }

  return new NextResponse(null, { status: statusByError[access], headers })
}
