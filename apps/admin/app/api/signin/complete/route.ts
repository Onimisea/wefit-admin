import { requestBackend } from "@workspace/api/server"

import { signinCompletion } from "@/lib/signin-contract"
import {
  completeAdminSession,
  dashboardHeaders,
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
  const input = signinCompletion.safeParse(body)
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
    return await completeAdminSession(data)
  } catch (error) {
    return signinBackendError(error)
  }
}
