import { BackendError } from "@workspace/api/server"

export function json(body: unknown, status: number, retryAfter?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" })
  if (retryAfter) headers.set("Retry-After", retryAfter)
  return Response.json(body, { status, headers })
}

async function readBody(request: Request, maxBodyBytes: number) {
  const reader = request.body?.getReader()
  if (!reader) return { status: 400 } as const
  const decoder = new TextDecoder("utf-8", { fatal: true })
  let size = 0
  let body = ""
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done)
        return { value: JSON.parse(body + decoder.decode()) as unknown }
      size += chunk.value.byteLength
      if (size > maxBodyBytes) {
        void reader.cancel().catch(() => {})
        return { status: 413 } as const
      }
      body += decoder.decode(chunk.value, { stream: true })
    }
  } catch {
    return { status: 400 } as const
  } finally {
    reader.releaseLock()
  }
}

export async function readSigninRequest(
  request: Request,
  maxBodyBytes: number
) {
  if (request.headers.get("origin") !== new URL(request.url).origin)
    return json({ error: "forbidden" }, 403)

  const contentType = request.headers
    .get("content-type")
    ?.split(";")[0]
    ?.trim()
    .toLowerCase()
  if (contentType !== "application/json")
    return json({ error: "unsupported_media_type" }, 415)

  const body = await readBody(request, maxBodyBytes)
  if (body.status) return json({ error: "invalid_request" }, body.status)
  return body.value
}

// API sign-in refusals the form can explain. Any other code is not passed on.
const signinRefusals: Record<string, number> = {
  account_not_found: 404,
  account_suspended: 403,
  account_unavailable: 403,
  setup_incomplete: 409,
  recovery_in_progress: 409,
  incorrect_password: 401,
  incorrect_code: 401,
  passkey_not_verified: 401,
  sign_in_expired: 401,
}

export function signinBackendError(error: unknown) {
  if (error instanceof BackendError) {
    const refusal = error.code ? signinRefusals[error.code] : undefined
    if (refusal) return json({ error: error.code }, refusal)
    switch (error.status) {
      case 401:
        return json({ error: "rejected" }, 401)
      case 422:
        return json({ error: "invalid_request" }, 422)
      case 429:
        return json({ error: "rate_limited" }, 429, error.retryAfter)
    }
  }
  return json({ error: "unavailable" }, 503)
}
