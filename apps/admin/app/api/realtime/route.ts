import {
  BackendError,
  backendOrigin,
  requestBackend,
} from "@workspace/api/server"
import { cookies } from "next/headers"
import { z } from "zod"

import {
  adminSessionCookie,
  bearer,
  sessionToken,
} from "@/lib/server/admin-session"
import { json } from "@/lib/server/signin-http"

const issued = z.object({ ticket: z.string() })
const statusCodes: Record<number, string> = {
  401: "session_expired",
  403: "forbidden",
  429: "rate_limited",
}

/** A ticket for one WebSocket. The browser never holds the session itself. */
export async function POST(request: Request) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "forbidden" }, 403)

  const token = sessionToken.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!token.success) return json({ error: "session_expired" }, 401)

  try {
    const { data } = await requestBackend("/v1/realtime/subscription", {
      method: "POST",
      headers: bearer(token.data),
      signal: request.signal,
      decode: (value) => issued.parse(value),
    })
    // The request above has proved the address is set.
    const url = backendOrigin()!.replace(/^http/, "ws") + "/v1/realtime"
    return json({ ticket: data.ticket, url }, 200)
  } catch (error) {
    const code =
      error instanceof BackendError ? statusCodes[error.status] : undefined
    if (error instanceof BackendError && code)
      return json({ error: code }, error.status, error.retryAfter)
    return json({ error: "unavailable" }, 503)
  }
}
