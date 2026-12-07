import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

import { realtimeSubscription } from "../lib/realtime-contract"

const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)

let sessionCookie: string | undefined
mock.module("next/headers", {
  namedExports: {
    cookies: async () => ({
      get: () =>
        sessionCookie === undefined ? undefined : { value: sessionCookie },
    }),
  },
})

const { POST } = await import("../app/api/realtime/route")

const origin = "https://admin.example.test"
const backend = "https://backend.example.test"
const handle = "A".repeat(43)
const subscription = {
  token: "v1.payload.signature",
  expires_at: 1_850_000_300,
  http_domain:
    "abcdefghijklmnopqrstuvwxyz.appsync-api.af-south-1.amazonaws.com",
  realtime_domain:
    "abcdefghijklmnopqrstuvwxyz.appsync-realtime-api.af-south-1.amazonaws.com",
  channels: ["/admin/waitlist", "/admin/members"],
}

function request(headers: HeadersInit = { origin }) {
  return new Request(origin + "/api/realtime", { method: "POST", headers })
}

function useBackend(t: TestContext, respond: () => Response) {
  const previousUrl = process.env.BACKEND_BASE_URL
  const previousKey = process.env.WEFIT_DASHBOARD_KEY
  process.env.BACKEND_BASE_URL = backend
  process.env.WEFIT_DASHBOARD_KEY = "k".repeat(48)
  sessionCookie = handle
  t.after(() => {
    sessionCookie = undefined
    for (const [name, value] of [
      ["BACKEND_BASE_URL", previousUrl],
      ["WEFIT_DASHBOARD_KEY", previousKey],
    ] as const) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
  })
  return t.mock.method(globalThis, "fetch", async () => respond())
}

test("the subscription is fetched with the web session and returned uncached", async (t) => {
  const upstream = useBackend(t, () => Response.json(subscription))

  const response = await POST(request())

  assert.equal(response.status, 200)
  assert.equal(response.headers.get("cache-control"), "no-store")
  assert.deepEqual(await response.json(), subscription)
  const [url, init] = upstream.mock.calls[0]!.arguments as [
    URL,
    RequestInit & { headers: Headers },
  ]
  assert.equal(String(url), backend + "/v1/realtime/subscription")
  assert.equal(init.method, "POST")
  assert.equal(
    new Headers(init.headers).get("authorization"),
    `WebSession ${handle}`
  )
  assert.equal(
    new Headers(init.headers).get("x-wefit-dashboard-key"),
    "k".repeat(48)
  )
})

test("a cross-site request is refused before anything is sent", async (t) => {
  const upstream = useBackend(t, () => Response.json(subscription))

  for (const headers of [
    {} as Record<string, string>,
    { origin: "https://evil.example.test" },
  ]) {
    const response = await POST(request(headers))
    assert.equal(response.status, 403)
    assert.deepEqual(await response.json(), { error: "forbidden" })
  }
  assert.equal(upstream.mock.callCount(), 0)
})

test("a missing or malformed session cookie is an expired session", async (t) => {
  const upstream = useBackend(t, () => Response.json(subscription))

  for (const value of [undefined, "short"]) {
    sessionCookie = value
    const response = await POST(request())
    assert.equal(response.status, 401)
    assert.deepEqual(await response.json(), { error: "session_expired" })
  }
  assert.equal(upstream.mock.callCount(), 0)
})

test("without a dashboard key the subscription is unavailable", async (t) => {
  const upstream = useBackend(t, () => Response.json(subscription))
  delete process.env.WEFIT_DASHBOARD_KEY

  const response = await POST(request())

  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { error: "unavailable" })
  assert.equal(upstream.mock.callCount(), 0)
})

test("known refusals keep their meaning and their retry hint", async (t) => {
  for (const [status, error, retry] of [
    [401, "session_expired", undefined],
    [403, "forbidden", undefined],
    [429, "rate_limited", "7"],
  ] as const) {
    useBackend(t, () =>
      Response.json(
        { error },
        { status, headers: retry ? { "retry-after": retry } : undefined }
      )
    )
    const response = await POST(request())
    assert.equal(response.status, status)
    assert.deepEqual(await response.json(), { error })
    assert.equal(response.headers.get("retry-after"), retry ?? null)
    mock.restoreAll()
  }
})

test("anything else the backend says is simply unavailable", async (t) => {
  for (const respond of [
    () => Response.json({ error: "Route unavailable" }, { status: 404 }),
    () => Response.json({ not: "a subscription" }),
    () => new Response("down", { status: 500 }),
  ]) {
    useBackend(t, respond)
    const response = await POST(request())
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { error: "unavailable" })
    mock.restoreAll()
  }
})

test("only hosts of the AWS realtime service are accepted in a subscription", () => {
  assert.equal(realtimeSubscription.safeParse(subscription).success, true)
  for (const change of [
    { http_domain: "evil.example.test" },
    { realtime_domain: "evil.example.test" },
    {
      realtime_domain:
        "abcdefghijklmnopqrstuvwxyz.appsync-realtime-api.af-south-1.amazonaws.com.evil.test",
    },
    { channels: [] },
    { channels: ["/admin/staff"] },
    { token: "has space" },
    { expires_at: 0 },
  ]) {
    assert.equal(
      realtimeSubscription.safeParse({ ...subscription, ...change }).success,
      false,
      JSON.stringify(change)
    )
  }
})
