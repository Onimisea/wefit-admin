import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

const serverOnlyModule = { cache: false, exports: {} }
mock.module("server-only", serverOnlyModule)

test("the shared client sends JSON and decodes the backend response", async (t) => {
  configureBackend(t)
  const { requestBackend } = await import("@workspace/api/server")
  const controller = new AbortController()
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, init?: RequestInit) => {
      assert.equal(String(url), "https://backend.example.test/v1/preferences")
      assert.equal(init?.method, "POST")
      assert.equal(init?.cache, "no-store")
      assert.equal(init?.redirect, "manual")
      assert.equal(init?.body, '{"theme":"dark"}')
      const headers = new Headers(init?.headers)
      assert.equal(headers.get("accept"), "application/json")
      assert.equal(headers.get("content-type"), "application/json")
      assert.equal(headers.get("authorization"), "Bearer example")
      assert.equal(headers.get("cookie"), null)
      // The API's WAF blocks requests without a User-Agent, and Worker fetch sends none.
      assert.equal(headers.get("user-agent"), "WeFit-Home/1.0")
      assert.equal(init?.signal?.aborted, false)
      return Response.json({ id: 1 }, { status: 201 })
    }
  )
  assert.deepEqual(
    await requestBackend("/v1/preferences", {
      method: "POST",
      headers: { Authorization: "Bearer example" },
      signal: controller.signal,
      body: { theme: "dark" },
      decode: (value) => (value as { id: number }).id,
    }),
    { status: 201, data: 1 }
  )
  assert.equal(fetch.mock.callCount(), 1)
  controller.abort()
  assert.equal(fetch.mock.calls[0]?.arguments[1]?.signal?.aborted, true)
})

test("the shared client reports upstream status and only forwards numeric retry delays", async (t) => {
  configureBackend(t)
  const { requestBackend } = await import("@workspace/api/server")
  for (const [status, header, retryAfter] of [
    [429, "60", "60"],
    [429, "Wed, 01 Jan 2025 00:00:00 GMT", undefined],
    [302, undefined, undefined],
  ] as const) {
    const fetch = t.mock.method(globalThis, "fetch", async () =>
      Response.json(
        { detail: "Private backend details" },
        { status, headers: header ? { "retry-after": header } : undefined }
      )
    )
    await assert.rejects(
      requestBackend("/healthz", { decode: (input) => input }),
      {
        kind: "upstream",
        message: "Backend request failed (upstream)",
        status,
        retryAfter,
      }
    )
    fetch.mock.restore()
  }

  t.mock.method(globalThis, "fetch", async () => new Response("invalid JSON"))
  await assert.rejects(
    requestBackend("/healthz", { decode: (input) => input }),
    { kind: "invalid_response", status: 502 }
  )
})

test("the shared client keeps only a well-formed error code from the backend", async (t) => {
  configureBackend(t)
  const { requestBackend } = await import("@workspace/api/server")
  for (const [body, code] of [
    [
      JSON.stringify({ error: "account_not_found", message: "No account." }),
      "account_not_found",
    ],
    [JSON.stringify({ error: "Not A Code" }), undefined],
    [JSON.stringify({ error: "x".repeat(65) }), undefined],
    [JSON.stringify({ error: 404 }), undefined],
    [JSON.stringify(["account_not_found"]), undefined],
    [JSON.stringify(null), undefined],
    ["not json", undefined],
    [JSON.stringify({ error: "a", pad: "x".repeat(5000) }), undefined],
  ] as const) {
    const fetch = t.mock.method(
      globalThis,
      "fetch",
      async () => new Response(body, { status: 404 })
    )
    const error = await requestBackend("/v1/auth/signin", {
      decode: (input) => input,
    }).catch((caught: unknown) => caught)
    assert.deepEqual(
      { ...(error as object), message: (error as Error).message },
      {
        status: 404,
        kind: "upstream",
        retryAfter: undefined,
        code,
        name: "BackendError",
        message: "Backend request failed (upstream)",
      }
    )
    assert.ok(!JSON.stringify(error).includes("No account."))
    fetch.mock.restore()
  }
})

test("the shared client validates runtime configuration and times out upstream work", async (t) => {
  configureBackend(t)
  const { backendOrigin, requestBackend } =
    await import("@workspace/api/server")
  const options = { decode: (input: unknown) => input }
  for (const value of [
    undefined,
    "http://example.com",
    "https://user@example.com",
    "https://example.com/path",
    "https://example.com/?x=1",
    "https://example.com/#fragment",
  ]) {
    if (value === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = value
    assert.equal(backendOrigin(), null)
  }
  await assert.rejects(requestBackend("/healthz", options), {
    kind: "configuration",
  })
  process.env.BACKEND_BASE_URL = "http://127.0.0.1:8000"
  assert.equal(backendOrigin(), "http://127.0.0.1:8000")
  await assert.rejects(requestBackend("//other.example.test", options), {
    kind: "configuration",
  })
  const missing = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("socket closed")
  })
  await assert.rejects(requestBackend("/healthz", options), {
    kind: "unavailable",
  })
  missing.mock.restore()
  const empty = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 204 })
  )
  assert.deepEqual(await requestBackend("/healthz", options), {
    status: 204,
    data: undefined,
  })
  empty.mock.restore()
  t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort())
  const timedOut = t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("invalid JSON")
  )
  await assert.rejects(requestBackend("/healthz", options), { kind: "timeout" })
  timedOut.mock.restore()
})

function configureBackend(t: TestContext) {
  const previous = process.env.BACKEND_BASE_URL
  process.env.BACKEND_BASE_URL = "https://backend.example.test"
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = previous
  })
}
