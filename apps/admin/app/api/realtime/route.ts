import { BackendError, requestBackend } from "@workspace/api/server"
import { cookies } from "next/headers"

import { realtimeSubscription } from "@/lib/realtime-contract"
import {
  adminSessionCookie,
  dashboardHeaders,
} from "@/lib/server/admin-session"
import { json } from "@/lib/server/signin-http"
import { flowHandle } from "@/lib/signin-contract"

const knownErrors = new Set(["session_expired", "forbidden", "rate_limited"])

export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "forbidden" }, 403)

  const handle = flowHandle.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!handle.success) return json({ error: "session_expired" }, 401)
  const headers = dashboardHeaders()
  if (!headers) return json({ error: "unavailable" }, 503)

  try {
    const { data } = await requestBackend("/v1/realtime/subscription", {
      method: "POST",
      headers: { ...headers, Authorization: `WebSession ${handle.data}` },
      signal: request.signal,
      decode: (value) => realtimeSubscription.parse(value),
    })
    return json(data, 200)
  } catch (error) {
    if (
      error instanceof BackendError &&
      error.code &&
      knownErrors.has(error.code)
    )
      return json({ error: error.code }, error.status, error.retryAfter)
    return json({ error: "unavailable" }, 503)
  }
}
