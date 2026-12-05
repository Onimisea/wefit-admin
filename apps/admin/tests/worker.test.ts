import assert from "node:assert/strict"
import { mock, test } from "node:test"

const render = mock.fn(async () => new Response("Vinext"))
const moduleOptions = { cache: false, defaultExport: { fetch: render } }
mock.module("vinext/server/fetch-handler", moduleOptions)
const { default: worker } = await import("../worker")

test("the Worker limits same-origin invitation POSTs before forwarding to Vinext", async (t) => {
  const limit = t.mock.fn(async ({ key }: { key: string }) => ({
    success: key === "allowed",
  }))
  const env = { INVITATION_RATE_LIMIT: { limit } }
  const context = { waitUntil: () => {} }
  const origin = "https://admin.example.org"
  const invite = origin + "/api/signin/invitation"
  const [other, get, crossOrigin, blocked, allowed] = await Promise.all([
    worker.fetch(
      new Request(origin + "/api/signin", { method: "POST" }),
      env,
      context
    ),
    worker.fetch(new Request(invite), env, context),
    worker.fetch(
      new Request(invite, {
        method: "POST",
        headers: { origin: "https://other.example.org" },
      }),
      env,
      context
    ),
    worker.fetch(
      new Request(invite, { method: "POST", headers: { origin } }),
      env,
      context
    ),
    worker.fetch(
      new Request(invite, {
        method: "POST",
        headers: { origin, "cf-connecting-ip": "allowed" },
      }),
      env,
      context
    ),
  ])
  assert.equal(blocked.status, 429)
  assert.equal(blocked.headers.get("cache-control"), "no-store")
  assert.equal(blocked.headers.get("retry-after"), "60")
  for (const response of [other, get, crossOrigin, allowed])
    assert.equal(await response.text(), "Vinext")
  assert.deepEqual(
    limit.mock.calls.map(({ arguments: args }) => args),
    [[{ key: "unknown" }], [{ key: "allowed" }]]
  )
  assert.equal(render.mock.callCount(), 4)
})
