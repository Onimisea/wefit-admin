import { BackendError, requestBackend } from "@workspace/api/server"
import { cookies } from "next/headers"

import {
  reauthenticated,
  reauthenticationCodeFlow,
  reauthenticationMethods,
  reauthenticationPasskey,
  reauthenticationPasswordFlow,
  reauthenticationRequest,
  totpEnabled,
  totpProvisioning,
  type ReauthenticationRequest,
} from "@/lib/reauthentication-contract"
import { flowHandle } from "@/lib/signin-contract"
import {
  adminSessionCookie,
  dashboardHeaders,
} from "@/lib/server/admin-session"
import { json, readSigninRequest } from "@/lib/server/signin-http"

const path = "/v1/auth/web-session/reauthenticate" as const
const knownErrors = new Set([
  "session_expired",
  "reauthentication_required",
  "authentication_forbidden",
  "authentication_rejected",
  "authentication_conflict",
  "incorrect_code",
  "incorrect_password",
  "passkey_not_verified",
  "sign_in_expired",
  "rate_limited",
  "invalid_request",
])

function upstreamRequest(input: ReauthenticationRequest) {
  switch (input.action) {
    case "methods":
      return { path, decode: reauthenticationMethods }
    case "passkey":
      return {
        path,
        body: { method: "passkey" },
        decode: reauthenticationPasskey,
      }
    case "verify_passkey": {
      const { flow_id, credential } = input
      return {
        path: `${path}/complete` as const,
        body: { step: "passkey", flow_id, credential },
        decode: reauthenticated,
      }
    }
    case "password_totp":
      return {
        path,
        body: { method: "password_totp" },
        decode: reauthenticationPasswordFlow,
      }
    case "verify_password":
      return {
        path: `${path}/complete` as const,
        body: {
          step: "password",
          flow_id: input.flow_id,
          password: input.password,
        },
        decode: reauthenticationCodeFlow,
      }
    case "verify_authenticator":
      return {
        path: `${path}/complete` as const,
        body: {
          step: "authenticator",
          flow_id: input.flow_id,
          code: input.code,
        },
        decode: reauthenticated,
      }
    case "verify_totp":
      return {
        path: `${path}/complete` as const,
        body: { step: "totp", code: input.code },
        decode: reauthenticated,
      }
    case "setup_totp":
      return {
        path: `${path}/totp-setup` as const,
        body: { step: "start" },
        decode: totpProvisioning,
      }
    case "confirm_totp":
      return {
        path: `${path}/totp-setup` as const,
        body: { step: "confirm", code: input.code },
        decode: totpEnabled,
      }
  }
}

export async function POST(request: Request) {
  const body = await readSigninRequest(request, 64 * 1024)
  if (body instanceof Response) return body
  const input = reauthenticationRequest.safeParse(body)
  if (!input.success) return json({ error: "invalid_request" }, 422)

  const handle = flowHandle.safeParse(
    (await cookies()).get(adminSessionCookie)?.value
  )
  if (!handle.success) return json({ error: "session_expired" }, 401)
  const headers = dashboardHeaders()
  if (!headers) return json({ error: "unavailable" }, 503)

  const upstream = upstreamRequest(input.data)
  try {
    const { data } = await requestBackend<unknown>(upstream.path, {
      method: upstream.body ? "POST" : "GET",
      headers: { ...headers, Authorization: `WebSession ${handle.data}` },
      body: upstream.body,
      signal: request.signal,
      decode: (value) => upstream.decode.parse(value),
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
