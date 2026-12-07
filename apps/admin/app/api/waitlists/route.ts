import { cookies } from "next/headers"

import { waitlistRequest } from "@/lib/waitlist-contract"
import { flowHandle } from "@/lib/signin-contract"
import { adminSessionCookie } from "@/lib/server/admin-session"
import { json, readSigninRequest } from "@/lib/server/signin-http"
import { runWaitlistRequest, waitlistError } from "@/lib/server/waitlists"

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 64 * 1024)
  if (body instanceof Response) return body
  const input = waitlistRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const handle = flowHandle.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!handle.success) return json({ error: "session_expired" }, 401)

  try {
    const result = await runWaitlistRequest(
      handle.data,
      input.data,
      request.signal
    )
    const response = json(result, 200)
    if ("revision" in result)
      response.headers.set("ETag", `"${result.revision}"`)
    return response
  } catch (error) {
    const { code, status, retryAfter } = waitlistError(error)
    return json({ error: code }, status, retryAfter)
  }
}
