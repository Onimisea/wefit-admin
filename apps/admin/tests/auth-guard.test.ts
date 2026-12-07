import assert from "node:assert/strict"
import { mock, test } from "node:test"

import { NextRequest } from "next/server"

import { guardAdminRequest } from "../lib/server/auth-guard"
const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)
const { config, proxy } = await import("../proxy")

function request(path: string, cookie?: string) {
  return new NextRequest(new URL(path, "https://admin.wefitwow.com"), {
    headers: cookie ? { Cookie: cookie } : {},
  })
}

test("the session entry points and the exact sign-out route are outside the staff guard", () => {
  const guarded = new RegExp("^" + config.matcher[0] + "$")

  for (const path of [
    "/signin",
    "/signin/glows.webp",
    "/api/signin",
    "/api/signin/complete",
    "/api/signout",
  ]) {
    assert.equal(guarded.test(path), false, path)
  }
  for (const path of [
    "/api/signin/complete/extra",
    "/api/signins",
    "/api/signout/extra",
    "/api/users",
  ]) {
    assert.equal(guarded.test(path), true, path)
  }
})

test("a missing session redirects pages to signin on the Admin origin", async () => {
  const response = await proxy(request("/users?filter=open"))

  assert.equal(response.status, 303)
  assert.equal(
    response.headers.get("location"),
    "https://admin.wefitwow.com/signin"
  )
  assert.equal(response.headers.get("cache-control"), "no-store")
})

test("a verified staff session can continue without caching", async () => {
  const response = await guardAdminRequest(
    request("/users", "__Host-wefit_admin=opaque-handle"),
    async (handle) => {
      assert.equal(handle, "opaque-handle")
      return "staff"
    }
  )

  assert.equal(response.headers.get("x-middleware-next"), "1")
  assert.equal(response.headers.get("cache-control"), "no-store")
})

test("a restricted session gets a forbidden response on pages and API routes", async () => {
  for (const path of ["/users", "/api/users"]) {
    const response = await guardAdminRequest(
      request(path, "__Host-wefit_admin=restricted"),
      async () => "forbidden"
    )

    assert.equal(response.status, 403)
    assert.equal(response.headers.get("x-middleware-next"), null)
    if (path.startsWith("/api/")) {
      assert.deepEqual(await response.json(), { error: "forbidden" })
    }
  }
})

test("a revoked session is denied on the API root", async () => {
  const response = await guardAdminRequest(
    request("/api", "__Host-wefit_admin=revoked"),
    async () => "session_expired"
  )

  assert.equal(response.status, 401)
  assert.deepEqual(await response.json(), { error: "session_expired" })
})

test("an unavailable verifier fails closed", async () => {
  const protectedRequest = request(
    "/api/users",
    "__Host-wefit_admin=unverified"
  )
  const responses = await Promise.all([
    proxy(protectedRequest),
    guardAdminRequest(protectedRequest, async () => {
      throw new Error("Core unavailable")
    }),
  ])

  for (const response of responses) {
    assert.equal(response.status, 503)
    assert.deepEqual(await response.json(), { error: "session_unavailable" })
  }
})
