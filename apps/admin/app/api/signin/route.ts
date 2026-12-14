import { requestBackend } from "@workspace/api/server"

import { signinRequest, signinStep } from "@/lib/signin-contract"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"

const maxBodyBytes = 8192

/** Checks the email and password with the WeFit API and names the next step. */
export async function POST(request: Request) {
  const body = await readSigninRequest(request, maxBodyBytes)
  if (body instanceof Response) return body
  const input = signinRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  try {
    const { data } = await requestBackend("/v1/auth/signin", {
      method: "POST",
      body: input.data,
      signal: request.signal,
      decode: (value) => signinStep.parse(value),
    })
    return json(data, 200)
  } catch (error) {
    return signinBackendError(error)
  }
}
