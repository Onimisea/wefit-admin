import { requestBackend } from "@workspace/api/server"
import { z } from "zod"

import {
  passkeyChallenge,
  signinRequest,
  type SigninRequest,
  type SigninResult,
} from "@/lib/signin-contract"
import { dashboardHeaders } from "@/lib/server/admin-session"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"

const maxBodyBytes = 8192

const backendStep = z.object({
  step: z.enum(["assert_passkey", "setup_passkey", "totp", "setup_totp"]),
})

// Each method may only answer with its own steps; anything else is treated as unavailable.
const resultByMethod: Record<
  SigninRequest["method"],
  Partial<Record<string, SigninResult["result"]>>
> = {
  passkey: { assert_passkey: "passkey_ready", setup_passkey: "setup_passkey" },
  password_totp: { totp: "code_required", setup_totp: "setup_totp" },
}

/** Starts sign-in with the WeFit API and tells the form which step comes next. */
export async function POST(request: Request) {
  const body = await readSigninRequest(request, maxBodyBytes)
  if (body instanceof Response) return body
  const input = signinRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  try {
    const headers =
      input.data.method === "passkey" ? dashboardHeaders() : undefined
    const { data } = await requestBackend("/v1/auth/signin", {
      method: "POST",
      headers,
      body: headers ? { ...input.data, client: "web" } : input.data,
      signal: request.signal,
      decode: (value) => {
        const { step } = backendStep.parse(value)
        if (step === "assert_passkey" && input.data.method === "passkey")
          return { step, challenge: passkeyChallenge.parse(value) }
        return { step }
      },
    })
    const result = resultByMethod[input.data.method][data.step]
    if (!result) return json({ error: "unavailable" }, 503)
    return json({ result, ...data.challenge }, 200)
  } catch (error) {
    return signinBackendError(error)
  }
}
