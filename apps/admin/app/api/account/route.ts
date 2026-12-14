import { cookies } from "next/headers"

import { accountRequest } from "@/lib/account-contract"
import { accountError, runAccountRequest } from "@/lib/server/account"
import { adminSessionCookie, sessionToken } from "@/lib/server/admin-session"
import { json, readSigninRequest } from "@/lib/server/signin-http"

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 4 * 1024)
  if (body instanceof Response) return body

  const input = accountRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const token = sessionToken.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!token.success) return json({ error: "session_expired" }, 401)

  try {
    const response = json(
      await runAccountRequest(token.data, input.data, request.signal),
      200
    )
    // Every session ended, this one too.
    if (input.data.action === "sign_out_all")
      response.headers.set(
        "Set-Cookie",
        `${adminSessionCookie}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`
      )
    return response
  } catch (error) {
    const { code, status, retryAfter } = accountError(error)
    return json({ error: code }, status, retryAfter)
  }
}
