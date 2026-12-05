import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)
const { POST } = await import("../app/api/signin/invitation/route")

const origin = "https://admin.example.test"
const token = "T".repeat(43)
const continuation = "I".repeat(43)
const flowId = "F".repeat(43)
const handle = "H".repeat(43)
const csrf = "S".repeat(43)
const invite = {
  account: "new",
  email: "staff@example.org",
  role: "Waitlist Admin",
  continuation,
}
const otp = {
  method: "password_totp",
  flow_id: flowId,
  password: "GoodPassword1!",
  code: "012345",
}
const validate = { action: "validate", token }
const complete = {
  action: "signin_complete",
  token,
  continuation,
  answer: { step: "totp", flow_id: flowId, code: "012345" },
}

function request(body: unknown, source = origin) {
  return new Request(origin + "/api/signin/invitation", {
    method: "POST",
    headers: { origin: source, "content-type": "application/json" },
    body: JSON.stringify(body),
  })
}

function mockCore(
  t: TestContext,
  responses: Response[],
  key: string | undefined = "test"
) {
  const oldBackend = process.env.BACKEND_BASE_URL
  const oldKey = process.env.WEFIT_DASHBOARD_KEY
  process.env.BACKEND_BASE_URL = "https://core.example.test"
  if (key === "") delete process.env.WEFIT_DASHBOARD_KEY
  else process.env.WEFIT_DASHBOARD_KEY = key
  t.after(() => {
    if (oldBackend === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = oldBackend
    if (oldKey === undefined) delete process.env.WEFIT_DASHBOARD_KEY
    else process.env.WEFIT_DASHBOARD_KEY = oldKey
  })
  return t.mock.method(
    globalThis,
    "fetch",
    async (_url: URL, _init: RequestInit) => responses.shift()!
  )
}

function session(seconds = 600, csrfToken = csrf) {
  const expires = Math.floor(Date.now() / 1000) + seconds
  return Response.json({
    web_session: handle,
    expires_at: expires,
    idle_expires_at: expires,
    csrf_token: csrfToken,
  })
}

test("an invite is exchanged without provisioning or setting a cookie", async (t) => {
  const core = mockCore(t, [Response.json({ ...invite, internal: "discard" })])
  const response = await POST(request(validate))
  assert.equal(response.status, 200)
  assert.equal(response.headers.get("set-cookie"), null)
  assert.equal(response.headers.get("cache-control"), "no-store")
  assert.deepEqual(await response.json(), invite)
  const [url, options] = core.mock.calls[0]!.arguments as [URL, RequestInit]
  assert.equal(url.pathname, "/v1/staff/invites/onboarding")
  assert.deepEqual(JSON.parse(String(options.body)), { token })
  assert.equal(
    new Headers(options.headers).get("x-wefit-dashboard-key"),
    "test"
  )
  assert.equal(core.mock.callCount(), 1)
})

test("only valid same-origin requests with a server key go to Core", async (t) => {
  const core = mockCore(t, [], "")
  assert.equal(
    (await POST(request(validate, "https://other.example"))).status,
    403
  )
  assert.equal(
    (await POST(request({ ...validate, token: "short" }))).status,
    422
  )
  assert.equal((await POST(request(validate))).status, 503)
  assert.equal(core.mock.callCount(), 0)
})

const uri = "otpauth://totp/WeFit?secret=JBSWY3DPEHPK3PXP"
for (const [body, reply, path, forwarded] of [
  [
    { action: "enroll", continuation, method: "password_totp" },
    { step: "provision_totp", flow_id: flowId, provisioning_uri: uri },
    "/v1/auth/mfa/enrollments",
    { source: "invite", continuation, method: "password_totp" },
  ],
  [
    { action: "enroll_complete", continuation, answer: otp },
    { step: "sign_in" },
    "/v1/auth/mfa/enrollments/complete",
    { ...otp, invitation_continuation: continuation },
  ],
  [
    {
      action: "signin",
      continuation,
      signin: {
        method: "password_totp",
        email: invite.email,
        password: otp.password,
      },
    },
    { step: "totp", flow_id: flowId },
    "/v1/auth/signin",
    {
      method: "password_totp",
      email: invite.email,
      password: otp.password,
      client: "web",
      invitation_continuation: continuation,
    },
  ],
] as const) {
  test(
    body.action + " forwards the invite-bound ceremony to Core",
    async (t) => {
      const core = mockCore(t, [Response.json(reply)])
      const response = await POST(request(body))
      assert.equal(response.status, 200)
      assert.equal(response.headers.get("set-cookie"), null)
      const [url, options] = core.mock.calls[0]!.arguments as [URL, RequestInit]
      assert.equal(url.pathname, path)
      assert.deepEqual(JSON.parse(String(options.body)), forwarded)
    }
  )
}

test("completion accepts the invite with CSRF before checking the role and issuing a cookie", async (t) => {
  const core = mockCore(t, [
    session(),
    Response.json({ role: invite.role }),
    Response.json({ staff: true }),
  ])
  const response = await POST(request(complete))
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { result: "authenticated" })
  assert.match(
    response.headers.get("set-cookie")!,
    /__Host-wefit_admin=.*Secure.*HttpOnly/i
  )
  const [initial, acceptance, verified] = core.mock.calls.map(
    ({ arguments: args }) => args as [URL, RequestInit]
  )
  assert.equal(initial![0].pathname, "/v1/auth/signin/complete")
  assert.deepEqual(JSON.parse(String(initial![1].body)), {
    ...complete.answer,
    client: "web",
    invitation_continuation: continuation,
  })
  assert.equal(acceptance![0].pathname, "/v1/staff/invites/accept")
  assert.deepEqual(JSON.parse(String(acceptance![1].body)), { token })
  const headers = new Headers(acceptance![1].headers)
  assert.equal(headers.get("x-csrf-token"), csrf)
  assert.equal(headers.get("authorization"), "WebSession " + handle)
  assert.equal(verified![0].pathname, "/v1/auth/web-session")
})

for (const [status, error, replies, calls] of [
  [401, "rejected", [session(-5)], 1],
  [503, "unavailable", [session(600, "")], 1],
  [404, "invite_invalid", [session(), new Response(null, { status: 404 })], 2],
  [
    409,
    "invite_role_changed",
    [session(), new Response(null, { status: 409 })],
    2,
  ],
  [
    429,
    "rate_limited",
    [new Response(null, { status: 429, headers: { "Retry-After": "30" } })],
    1,
  ],
  [
    403,
    "no_staff_access",
    [
      session(),
      Response.json({ role: invite.role }),
      Response.json({ staff: false }),
    ],
    3,
  ],
] as const) {
  test("onboarding issues no cookie after " + error, async (t) => {
    const core = mockCore(t, [...replies])
    const response = await POST(request(complete))
    assert.equal(response.status, status)
    assert.deepEqual(await response.json(), { error })
    assert.equal(response.headers.get("set-cookie"), null)
    assert.equal(core.mock.callCount(), calls)
  })
}

test("invalid authenticator provisioning from Core is rejected", async (t) => {
  const replies = ["not a URI", "otpauth://totp/WeFit"].map(
    (provisioning_uri) =>
      Response.json({
        step: "provision_totp",
        flow_id: flowId,
        provisioning_uri,
      })
  )
  mockCore(t, replies)
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await POST(
      request({ action: "enroll", continuation, method: "password_totp" })
    )
    assert.equal(response.status, 503)
  }
})
