import "server-only"

const timeoutMs = 8_000
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"])

export class BackendError extends Error {
  constructor(
    public readonly status: number,
    public readonly kind:
      | "configuration"
      | "upstream"
      | "unavailable"
      | "timeout"
      | "invalid_response",
    public readonly retryAfter?: string
  ) {
    super(`Backend request failed (${kind})`)
    this.name = "BackendError"
  }
}

export function backendOrigin() {
  const url = URL.parse(process.env.BACKEND_BASE_URL ?? "")
  if (
    !url ||
    (url.protocol !== "https:" &&
      !(url.protocol === "http:" && loopback.has(url.hostname))) ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  )
    return null
  return url.origin
}

type Options<T> = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
  body?: unknown
  headers?: HeadersInit
  signal?: AbortSignal
  decode: (value: unknown) => T
}

export async function requestBackend<T>(
  path: `/${string}`,
  options: Options<T>
) {
  const origin = backendOrigin()
  if (!origin) throw new BackendError(503, "configuration")

  const url = new URL(path, origin)
  if (url.origin !== origin || url.username || url.password || url.hash) {
    throw new BackendError(500, "configuration")
  }

  const headers = new Headers(options.headers)
  headers.set("accept", "application/json")
  // The API's WAF blocks requests without a User-Agent, and Worker fetch sends none.
  headers.set("user-agent", "WeFit-Home/1.0")
  if (options.body !== undefined)
    headers.set("content-type", "application/json")
  const timeout = AbortSignal.timeout(timeoutMs)
  const signal = options.signal
    ? AbortSignal.any([options.signal, timeout])
    : timeout

  try {
    const response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: JSON.stringify(options.body),
      cache: "no-store",
      redirect: "manual",
      signal,
    })
    if (!response.ok) {
      const retryAfter = response.headers.get("retry-after") ?? ""
      await response.body?.cancel()
      throw new BackendError(
        response.status,
        "upstream",
        /^\d{1,6}$/.test(retryAfter) ? retryAfter : undefined
      )
    }
    try {
      const data = response.status === 204 ? undefined : await response.json()
      return { status: response.status, data: options.decode(data) }
    } catch (error) {
      if (signal.aborted) throw error
      throw new BackendError(502, "invalid_response")
    }
  } catch (error) {
    if (error instanceof BackendError) throw error
    if (timeout.aborted) throw new BackendError(504, "timeout")
    throw new BackendError(502, "unavailable")
  }
}
