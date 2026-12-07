import { expect, test } from "@playwright/test"

const protectedPaths = [
  "/",
  "/waitlists",
  "/waitlists/entry",
  "/users",
  "/users/member",
  "/admins",
  "/admins/staff",
  "/profile",
  "/profile/security",
]

for (const path of protectedPaths) {
  test(
    "an unauthenticated request redirects from " + path,
    async ({ request }) => {
      const response = await request.get(path, { maxRedirects: 0 })

      expect(response.status()).toBe(303)
      expect(response.headers()["location"]).toBe("/signin")
      expect(response.headers()["cache-control"]).toBe("no-store")
    }
  )
}

test("protected pages stay closed when session verification is unavailable", async ({
  request,
}) => {
  const response = await request.get("/", {
    headers: { Cookie: "__Host-wefit_admin=unverified" },
    maxRedirects: 0,
  })

  expect(response.status()).toBe(503)
  expect(response.headers()["cache-control"]).toBe("no-store")
})

test("a protected POST redirects without resubmitting its body", async ({
  request,
}) => {
  const response = await request.post("/waitlists", { maxRedirects: 0 })

  expect(response.status()).toBe(303)
  expect(response.headers()["location"]).toBe("/signin")
})

test("the redirect keeps protected query parameters out of the signin URL", async ({
  request,
}) => {
  const response = await request.get("/users?email=someone%40example.com", {
    maxRedirects: 0,
  })

  expect(response.headers()["location"]).toBe("/signin")
})

test("the guard leaves the signin URL public", async ({ request }) => {
  const response = await request.get("/signin", { maxRedirects: 0 })

  expect(response.headers()["location"]).toBeUndefined()
  expect(response.status()).toBeLessThan(500)
})

test("the signin start is reachable without a session", async ({
  request,
  baseURL,
}) => {
  const response = await request.post("/api/signin", {
    headers: { origin: new URL(baseURL!).origin },
    data: { email: "staff@wefitwow.com", method: "passkey" },
    maxRedirects: 0,
  })

  expect(response.headers()["location"]).toBeUndefined()
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).not.toEqual({ error: "session_expired" })
})

test("public assets are outside the guard", async ({ request }) => {
  const icon = await request.get("/wefit-icon.png", { maxRedirects: 0 })

  expect(icon.ok()).toBe(true)
})

test("a protected API route rejects unauthenticated requests with JSON", async ({
  request,
}) => {
  const response = await request.post("/api/waitlists", { maxRedirects: 0 })

  expect(response.status()).toBe(401)
  expect(response.headers()["cache-control"]).toBe("no-store")
  expect(await response.json()).toEqual({ error: "session_expired" })
})
