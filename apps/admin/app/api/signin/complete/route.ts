import { requestBackend } from "@workspace/api/server"
import { z } from "zod"

import {
  authenticatorSetup,
  resetStarted,
  signinCompletion,
  signinStep,
  type SigninCompletion,
} from "@/lib/signin-contract"
import { completeAdminSession } from "@/lib/server/admin-session"
import {
  json,
  readSigninRequest,
  signinBackendError,
} from "@/lib/server/signin-http"

const session = z.object({ session_token: z.string() })
const newSession = session.extend({ backup_codes: z.array(z.string()) })

async function send<T>(
  path: `/${string}`,
  body: unknown,
  reply: z.ZodType<T>,
  signal: AbortSignal
) {
  const { data } = await requestBackend(path, {
    method: "POST",
    body,
    signal,
    decode: (value) => reply.parse(value),
  })
  return data
}

async function complete(input: SigninCompletion, signal: AbortSignal) {
  const { step, ...body } = input
  switch (step) {
    case "forgot":
      return json(
        await send("/v1/auth/password/forgot", body, resetStarted, signal),
        200
      )
    case "reset":
      await send("/v1/auth/password/reset", body, z.undefined(), signal)
      return json({ result: "reset" }, 200)
    case "password":
      return json(
        await send("/v1/auth/password/first-change", body, signinStep, signal),
        200
      )
    case "setup":
      return json(
        await send("/v1/auth/totp/setup", body, authenticatorSetup, signal),
        200
      )
    case "confirm": {
      const done = await send("/v1/auth/totp/confirm", body, newSession, signal)
      return completeAdminSession(done.session_token, {
        backup_codes: done.backup_codes,
      })
    }
    default: {
      const path =
        step === "totp" ? "/v1/auth/signin/totp" : "/v1/auth/signin/backup-code"
      const done = await send(path, body, session, signal)
      return completeAdminSession(done.session_token)
    }
  }
}

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 8192)
  if (body instanceof Response) return body
  const input = signinCompletion.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  try {
    return await complete(input.data, request.signal)
  } catch (error) {
    return signinBackendError(error)
  }
}
