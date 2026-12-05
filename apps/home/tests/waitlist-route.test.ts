import assert from "node:assert/strict"
import { mock, test } from "node:test"

const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)

const origin = "https://home.example.test"
const token = "A".repeat(43)
const email = { email: "person@example.com" }

function request(path: string, input: unknown, headers?: HeadersInit) {
  const requestHeaders = new Headers(headers)
  if (!requestHeaders.has("origin")) requestHeaders.set("origin", origin)
  if (!requestHeaders.has("content-type"))
    requestHeaders.set("content-type", "application/json")
  return new Request(origin + path, {
    method: "POST",
    headers: requestHeaders,
    body: JSON.stringify(input),
  })
}

test("email requests reach only the matching backend operation", async (t) => {
  const { POST } = await import("../app/api/waitlist/email/route")
  const previous = process.env.BACKEND_BASE_URL
  process.env.BACKEND_BASE_URL = "https://backend.example.test"
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = previous
  })

  const upstream = t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, options: RequestInit) => {
      assert.equal(
        String(url),
        "https://backend.example.test/v1/waitlist/verify/email"
      )
      assert.equal(options.method, "POST")
      assert.equal(new Headers(options.headers).get("cookie"), null)
      assert.deepEqual(JSON.parse(String(options.body)), email)
      return Response.json(
        { challenge_id: token, private: "discard" },
        { status: 202 }
      )
    }
  )

  const path = "/api/waitlist/email"
  assert.equal(
    (await POST(request(path, email, { origin: "https://other.example.test" })))
      .status,
    403
  )
  assert.equal(
    (await POST(request(path, { ...email, role: "staff" }))).status,
    422
  )
  const response = await POST(request(path, email, { cookie: "session=test" }))
  assert.equal(response.status, 202)
  assert.equal(response.headers.get("cache-control"), "no-store")
  assert.deepEqual(await response.json(), { challenge_id: token })
  assert.equal(upstream.mock.callCount(), 1)
})

test("the waitlist boundary limits the body and returns public error responses", async (t) => {
  const { POST: confirm } = await import("../app/api/waitlist/email/route")
  const { POST: verify } =
    await import("../app/api/waitlist/email/verify/route")
  const { POST: join } = await import("../app/api/waitlist/route")
  const previous = process.env.BACKEND_BASE_URL
  process.env.BACKEND_BASE_URL = "https://backend.example.test"
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = previous
  })

  const path = "/api/waitlist/email"
  const verifyPath = path + "/verify"
  const joinPath = "/api/waitlist"
  const code = { challenge_id: token, code: "012345" }
  const details = {
    email_verification_token: token,
    whatsapp_number: "+2348031234567",
    full_name: "Ada Okafor",
    wellness_goal: "Walk each morning.",
  }
  const makeRaw = (body?: BodyInit) =>
    new Request(origin + path, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body,
    })
  assert.equal((await confirm(makeRaw())).status, 400)
  assert.equal((await confirm(makeRaw("{"))).status, 400)
  assert.equal((await confirm(makeRaw(new Uint8Array([255])))).status, 400)
  assert.equal((await confirm(makeRaw("a".repeat(8193)))).status, 413)
  assert.equal(
    (await confirm(request(path, email, { "content-type": "text/plain" })))
      .status,
    415
  )
  assert.equal(
    (await confirm(new Request(origin + path, { headers: { origin } }))).status,
    415
  )
  assert.equal(
    (
      await join(
        request(joinPath, { ...details, wellness_goal: "a".repeat(501) })
      )
    ).status,
    422
  )
  for (const value of [
    "a".repeat(65) + "@example.com",
    "foo@bad-domain",
    "a".repeat(253) + "@example.com",
  ])
    assert.equal((await confirm(request(path, { email: value }))).status, 422)

  const replies = [
    Response.json({ email_verification_token: token, private: "discard" }),
    Response.json({ private: "discard" }, { status: 400 }),
    Response.json({ private: "discard" }, { status: 401 }),
    Response.json({ private: "discard" }, { status: 422 }),
    Response.json(
      { private: "discard" },
      { status: 429, headers: { "retry-after": "60" } }
    ),
    Response.json({ private: "discard" }, { status: 409 }),
    Response.json({ private: "discard" }, { status: 409 }),
    Response.json({ private: "discard" }, { status: 500 }),
    Response.json({ challenge_id: token }, { status: 201 }),
    Response.json({ private: "discard" }, { status: 201 }),
  ]
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (_url: URL, _options: RequestInit) => replies.shift()!
  )
  const proof = await verify(request(verifyPath, code))
  assert.deepEqual(await proof.json(), { email_verification_token: token })
  assert.equal(proof.status, 200)
  for (const [handler, input, status, error] of [
    [verify, request(verifyPath, code), 400, "verification_rejected"],
    [verify, request(verifyPath, code), 400, "verification_rejected"],
    [join, request(joinPath, details), 422, "invalid_request"],
    [confirm, request(path, email), 429, "rate_limited"],
    [join, request(joinPath, details), 409, "already_on_waitlist"],
    [confirm, request(path, email), 503, "waitlist_unavailable"],
    [confirm, request(path, email), 503, "waitlist_unavailable"],
    [confirm, request(path, email), 503, "waitlist_unavailable"],
    [join, request(joinPath, details), 503, "waitlist_unavailable"],
  ] as const) {
    const response = await handler(input)
    assert.equal(response.status, status)
    assert.equal(response.headers.get("cache-control"), "no-store")
    if (status === 429) assert.equal(response.headers.get("retry-after"), "60")
    assert.deepEqual(
      await response.json(),
      status === 409
        ? { error, message: "Congratulations, you are already in the waitlist" }
        : { error }
    )
  }
  assert.deepEqual(
    fetch.mock.calls.map(
      ({ arguments: [url] }) => new URL(String(url)).pathname
    ),
    [
      "/v1/waitlist/verify/email/verify",
      "/v1/waitlist/verify/email/verify",
      "/v1/waitlist/verify/email/verify",
      "/v1/waitlist",
      "/v1/waitlist/verify/email",
      "/v1/waitlist",
      "/v1/waitlist/verify/email",
      "/v1/waitlist/verify/email",
      "/v1/waitlist/verify/email",
      "/v1/waitlist",
    ]
  )
})

test("only a canonical WhatsApp handoff can leave the signup route", async (t) => {
  const { POST } = await import("../app/api/waitlist/route")
  const previous = process.env.BACKEND_BASE_URL
  process.env.BACKEND_BASE_URL = "https://backend.example.test"
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = previous
  })
  const text =
    "Hello%2C%20I%27m%20Ada%20Okafor.%20Please%20add%20me%20to%20the%20WeFit%20waitlist%20group."
  const valid = `https://wa.me/15005550006?text=${text}`
  const values = [
    valid.replace(
      text,
      "Hello%2C%20please%20add%20me%20to%20the%20WeFit%20waitlist%20group."
    ),
    valid.replace("Ada%20Okafor", "Sam%20Okafor"),
    "invalid",
    `https://fake.example.test/15005550006?text=${text}`,
    valid.replace("https://", "https://user@"),
    valid.replace("https://", "https://:pass@"),
    valid + "#bad",
    valid.replace("/15005550006", "/abc"),
    valid + "&extra=private",
    valid.replace(text, "private"),
    valid,
  ]
  const id = "aaaaaaaa-aaaa-7aaa-8aaa-aaaaaaaaaaaa"
  t.mock.method(globalThis, "fetch", async () =>
    Response.json(
      {
        id,
        status: "confirmed",
        whatsapp_url: values.shift(),
        private: "discard",
      },
      { status: 201 }
    )
  )
  const input = {
    email_verification_token: token,
    whatsapp_number: "+2348031234567",
    full_name: "Ada Okafor",
    wellness_goal: "Walk each morning.",
  }
  for (let index = 0; index < 10; index++)
    assert.equal((await POST(request("/api/waitlist", input))).status, 503)
  const accepted = await POST(request("/api/waitlist", input))
  assert.equal(accepted.status, 201)
  assert.deepEqual(await accepted.json(), {
    id,
    status: "confirmed",
    whatsapp_url: valid,
  })
})
