import { cookies } from "next/headers"

import { adminSessionCookie, sessionToken } from "@/lib/server/admin-session"
import { json, readSigninRequest } from "@/lib/server/signin-http"
import { adminError, runAdminRequest } from "@/lib/server/admins"
import { adminRequest } from "@/lib/admins-contract"

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 4 * 1024)
  if (body instanceof Response) return body

  const input = adminRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const token = sessionToken.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!token.success) return json({ error: "session_expired" }, 401)

  try {
    return json(
      await runAdminRequest(token.data, input.data, request.signal),
      200
    )
  } catch (error) {
    const { code, status, retryAfter } = adminError(error)
    return json({ error: code }, status, retryAfter)
  }
}
