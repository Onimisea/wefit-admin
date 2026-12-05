import { requestBackend } from "@workspace/api/server"
import { decodeSigninStart, signinRequest } from "@/lib/signin-contract"
import { dashboardHeaders } from "@/lib/server/admin-session"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"

const maxBodyBytes = 8192

/** Starts sign-in with the WeFit API and tells the form which step comes next. */
export async function POST(request: Request) {
  const body = await readSigninRequest(request, maxBodyBytes)
  if (body instanceof Response) return body
  const input = signinRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  try {
    const headers = dashboardHeaders()
    const { data } = await requestBackend("/v1/auth/signin", {
      method: "POST",
      headers,
      body: headers ? { ...input.data, client: "web" } : input.data,
      signal: request.signal,
      decode: (value) => decodeSigninStart(value, input.data.method),
    })
    return json(data, 200)
  } catch (error) {
    return signinBackendError(error)
  }
}
