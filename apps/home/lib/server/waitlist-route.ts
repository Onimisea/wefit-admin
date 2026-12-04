import "server-only"

import { BackendError } from "@workspace/api/server"
import type { ZodType } from "zod"

import { duplicateMessage } from "../waitlist-contract"

const maxBodyBytes = 8192

function json(body: unknown, status: number, retryAfter?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" })
  if (retryAfter) headers.set("Retry-After", retryAfter)
  return Response.json(body, { status, headers })
}

async function readBody(request: Request) {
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

export function waitlistPost<Input, Output>(
  schema: ZodType<Input>,
  successStatus: number,
  operation: (value: Input, signal: AbortSignal) => Promise<Output>
) {
  return async (request: Request) => {
    if (request.headers.get("origin") !== new URL(request.url).origin)
      return json({ error: "forbidden" }, 403)

    const contentType = request.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
      .toLowerCase()
    if (contentType !== "application/json")
      return json({ error: "unsupported_media_type" }, 415)

    const body = await readBody(request)
    if (body.status) return json({ error: "invalid_request" }, body.status)
    const input = schema.safeParse(body.value)
    if (!input.success) return json({ error: "invalid_request" }, 422)

    try {
      return json(await operation(input.data, request.signal), successStatus)
    } catch (error) {
      if (error instanceof BackendError) {
        switch (error.status) {
          case 400:
          case 401:
            return json({ error: "verification_rejected" }, 400)
          case 409:
            if (successStatus === 201)
              return json(
                { error: "already_on_waitlist", message: duplicateMessage },
                409
              )
            break
          case 422:
            return json({ error: "invalid_request" }, 422)
          case 429:
            return json({ error: "rate_limited" }, 429, error.retryAfter)
        }
      }
      return json({ error: "waitlist_unavailable" }, 503)
    }
  }
}
