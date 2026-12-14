import { BackendError, requestBackend } from "@workspace/api/server"

import {
  accountRefusals,
  newBackupCodes,
  type AccountRequest,
} from "../account-contract"
import { authenticatorSetup } from "../signin-contract"
import { bearer } from "./admin-session"

const routes = {
  change_password: "/v1/auth/password/change",
  start_email: "/v1/auth/email/change",
  confirm_email: "/v1/auth/email/change/confirm",
  start_authenticator: "/v1/auth/totp/replace",
  confirm_authenticator: "/v1/auth/totp/replace/confirm",
  backup_codes: "/v1/auth/backup-codes",
  sign_out_all: "/v1/auth/signout-all",
} as const satisfies Record<AccountRequest["action"], `/${string}`>

export async function runAccountRequest(
  token: string,
  input: AccountRequest,
  signal: AbortSignal
) {
  async function send(
    path: `/${string}`,
    body: unknown,
    expected: number,
    decode: (value: unknown) => unknown = () => undefined
  ) {
    const { status, data } = await requestBackend(path, {
      method: "POST",
      headers: bearer(token),
      body,
      signal,
      decode,
    })
    if (status !== expected) throw new BackendError(502, "invalid_response")
    return data
  }

  const { action, ...rest } = input
  const { proof, ...fields } = rest as typeof rest & {
    proof?: { password: string; code: string }
  }
  if (proof) await send("/v1/auth/verify", proof, 204)
  const body = Object.keys(fields).length ? fields : undefined

  if (action === "start_authenticator")
    return send(routes[action], body, 200, (value) =>
      authenticatorSetup.parse(value)
    )
  if (action === "backup_codes")
    return send(routes[action], body, 200, (value) =>
      newBackupCodes.parse(value)
    )
  await send(routes[action], body, action === "start_email" ? 202 : 204)
  return { done: true }
}

const refusals = new Set<string>(accountRefusals)

export function accountError(error: unknown) {
  if (error instanceof BackendError) {
    if (error.code && refusals.has(error.code))
      return {
        code: error.code,
        status: error.status,
        retryAfter: error.retryAfter,
      }
    if (error.status === 401) return { code: "session_expired", status: 401 }
    if (error.status === 403) return { code: "not_allowed", status: 403 }
  }
  return { code: "unavailable", status: 503 }
}
