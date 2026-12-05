import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)

const { POST } = await import("../app/api/signin/route")

const origin = "https://admin.example.test"
const backend = "https://backend.example.test"
const handle = "A".repeat(43)
const passkey = { email: "staff@wefitwow.com", method: "passkey" }
const password = {
  email: "staff@wefitwow.com",
  method: "password_totp",
  password: "Str0ng!Password",
}

function request(input: unknown, headers?: HeadersInit, raw?: string) {
  const requestHeaders = new Headers(headers)
  if (!requestHeaders.has("origin")) requestHeaders.set("origin", origin)
  if (!requestHeaders.has("content-type"))
    requestHeaders.set("content-type", "application/json")
  return new Request(origin + "/api/signin", {
    method: "POST",
    headers: requestHeaders,
    body: raw ?? JSON.stringify(input),
  })
}

function useBackend(t: TestContext, respond: () => Response) {
  const previous = process.env.BACKEND_BASE_URL
  process.env.BACKEND_BASE_URL = backend
  t.after(() => {
    if (previous === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = previous
  })
  return t.mock.method(globalThis, "fetch", async () => respond())
}

async function result(response: Response) {
  assert.equal(response.headers.get("cache-control"), "no-store")
  return { status: response.status, body: await response.json() }
}

test("a passkey start sends only the email and method to the sign-in API", async (t) => {
  const upstream = useBackend(t, () =>
    Response.json({
      step: "assert_passkey",
      flow_id: handle,
      public_key: { challenge: "secret-challenge" },
    })
  )

  const response = await POST(request(passkey, { cookie: "session=x" }))

  assert.deepEqual(await result(response), {
    status: 200,
    body: {
      result: "passkey_ready",
      flow_id: handle,
      public_key: { challenge: "secret-challenge" },
    },
  })
  const [url, options] = upstream.mock.calls[0]!.arguments as [URL, RequestInit]
  assert.equal(String(url), backend + "/v1/auth/signin")
  assert.equal(options.method, "POST")
  assert.equal(new Headers(options.headers).get("cookie"), null)
  assert.deepEqual(JSON.parse(String(options.body)), passkey)
})

test("a password start returns the authenticator challenge handle", async (t) => {
  const upstream = useBackend(t, () =>
    Response.json({ step: "totp", flow_id: handle })
  )

  const response = await POST(request(password))
  const body = await result(response)

  assert.deepEqual(body, {
    status: 200,
    body: { result: "code_required", flow_id: handle },
  })
  const options = upstream.mock.calls[0]!.arguments[1] as RequestInit
  assert.deepEqual(JSON.parse(String(options.body)), password)
})

test("a password start requires a valid authenticator challenge handle", async (t) => {
  useBackend(t, () => Response.json({ step: "totp" }))
  assert.deepEqual(await result(await POST(request(password))), {
    status: 503,
    body: { error: "unavailable" },
  })
})

test("signin accepts 8 to 32 characters, counting each emoji once, without altering the password", async (t) => {
  const upstream = useBackend(t, () =>
    Response.json({ step: "totp", flow_id: handle })
  )
  for (const value of ["x".repeat(8), " 🙂" + "🙂".repeat(29) + " "]) {
    assert.equal(
      (await POST(request({ ...password, password: value }))).status,
      200
    )
    const options = upstream.mock.calls.at(-1)!.arguments[1] as RequestInit
    assert.equal(JSON.parse(String(options.body)).password, value)
  }

  for (const value of ["", "x".repeat(7), "🙂".repeat(7), "x".repeat(33)]) {
    assert.equal(
      (await POST(request({ ...password, password: value }))).status,
      422
    )
  }
  assert.equal(upstream.mock.callCount(), 2)
})

for (const [input, step, expected] of [
  [passkey, "setup_passkey", "setup_passkey"],
  [password, "setup_totp", "setup_totp"],
] as const) {
  test(`${step} is passed on as setup instructions`, async (t) => {
    useBackend(t, () =>
      Response.json({ step, next_steps: ["sign_in_with_passkey"] })
    )

    assert.deepEqual(await result(await POST(request(input))), {
      status: 200,
      body: { result: expected },
    })
  })
}

for (const [input, reply] of [
  [passkey, { step: "totp", flow_id: handle }],
  [passkey, { step: "setup_totp", next_steps: [] }],
  [password, { step: "assert_passkey", flow_id: handle, public_key: {} }],
  [password, { step: "setup_passkey", next_steps: [] }],
  [password, { step: "authenticated", access_token: "jwt" }],
] as const) {
  test(`an answer for the wrong method (${reply.step}) is treated as unavailable`, async (t) => {
    useBackend(t, () => Response.json(reply))

    assert.deepEqual(await result(await POST(request(input))), {
      status: 503,
      body: { error: "unavailable" },
    })
  })
}

for (const [status, expected, retryAfter] of [
  [401, { status: 401, body: { error: "rejected" } }, null],
  [422, { status: 422, body: { error: "invalid_request" } }, null],
  [429, { status: 429, body: { error: "rate_limited" } }, "30"],
  [503, { status: 503, body: { error: "unavailable" } }, null],
  [500, { status: 503, body: { error: "unavailable" } }, null],
] as const) {
  test(`a ${status} from the API becomes ${expected.status}`, async (t) => {
    useBackend(
      t,
      () =>
        new Response(null, {
          status,
          headers: retryAfter ? { "retry-after": retryAfter } : {},
        })
    )

    const response = await POST(request(password))

    assert.deepEqual(await result(response), expected)
    assert.equal(response.headers.get("retry-after"), retryAfter)
  })
}

for (const [status, code] of [
  [404, "account_not_found"],
  [403, "account_suspended"],
  [403, "account_unavailable"],
  [409, "setup_incomplete"],
  [409, "recovery_in_progress"],
  [401, "incorrect_password"],
  [401, "incorrect_code"],
  [401, "passkey_not_verified"],
  [401, "sign_in_expired"],
] as const) {
  test(`the API's ${code} answer reaches the form with its status`, async (t) => {
    useBackend(t, () =>
      Response.json({ error: code, message: "Not passed on." }, { status })
    )

    const response = await POST(request(password))

    assert.deepEqual(await result(response), { status, body: { error: code } })
  })
}

test("an unknown API error code is never passed on", async (t) => {
  useBackend(t, () =>
    Response.json({ error: "made_up", message: "Private" }, { status: 404 })
  )

  const response = await POST(request(password))

  assert.deepEqual(await result(response), {
    status: 503,
    body: { error: "unavailable" },
  })
})

test("requests from another origin or of the wrong type never reach the API", async (t) => {
  const upstream = useBackend(t, () => Response.json({}))

  const cases: [Request, number][] = [
    [request(passkey, { origin: "https://other.example.test" }), 403],
    [request(passkey, { "content-type": "text/plain" }), 415],
    [request(undefined, undefined, "{not json"), 400],
    [request(undefined, undefined, "x".repeat(9000)), 413],
    [request({ ...passkey, role: "staff" }), 422],
    [request({ ...passkey, password: "extra" }), 422],
    [request({ email: "not-an-email", method: "passkey" }), 422],
    [request({ ...password, password: "" }), 422],
    [request({ ...password, password: "x".repeat(33) }), 422],
    [request({ email: "staff@wefitwow.com", method: "sms" }), 422],
  ]
  for (const [input, status] of cases) {
    const response = await POST(input)
    assert.equal(response.status, status)
    assert.equal(response.headers.get("cache-control"), "no-store")
  }
  assert.equal(upstream.mock.callCount(), 0)
})

test("a request without a body is rejected", async () => {
  const response = await POST(
    new Request(origin + "/api/signin", {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
    })
  )

  assert.equal(response.status, 400)
})

const { POST: complete } = await import("../app/api/signin/complete/route")
const { verifyAdminSession } = await import("../lib/server/admin-session")
const challengeAnswer = {
  step: "passkey",
  flow_id: handle,
  credential: {
    id: "YWJj",
    rawId: "YWJj",
    type: "public-key",
    clientExtensionResults: {},
    response: {
      clientDataJSON: "YWJj",
      authenticatorData: "YWJj",
      signature: "YWJj",
    },
  },
}
const sessionHandle = "B".repeat(43)

function setDashboardKey(t: TestContext, value: string | undefined) {
  const original = process.env.WEFIT_DASHBOARD_KEY
  if (value === undefined) delete process.env.WEFIT_DASHBOARD_KEY
  else process.env.WEFIT_DASHBOARD_KEY = value
  t.after(() => {
    if (original === undefined) delete process.env.WEFIT_DASHBOARD_KEY
    else process.env.WEFIT_DASHBOARD_KEY = original
  })
}

function issuedSession(seconds = 900) {
  const expires = Math.floor(Date.now() / 1000) + seconds
  return Response.json({
    web_session: sessionHandle,
    expires_at: expires,
    idle_expires_at: expires,
    csrf_token: "C".repeat(43),
  })
}

test("configured passkey start requests a Core web ceremony", async (t) => {
  setDashboardKey(t, "test-dashboard-key")
  const upstream = useBackend(t, () => Response.json({ step: "setup_passkey" }))
  assert.equal((await POST(request(passkey))).status, 200)
  const [, options] = upstream.mock.calls[0]!.arguments as [URL, RequestInit]
  assert.equal(
    new Headers(options.headers).get("x-wefit-dashboard-key"),
    "test-dashboard-key"
  )
  assert.deepEqual(JSON.parse(String(options.body)), {
    ...passkey,
    client: "web",
  })
})

test("Core-confirmed staff signin sets a secure opaque session cookie", async (t) => {
  setDashboardKey(t, "test-dashboard-key")
  const responses = [issuedSession(), Response.json({ staff: true })]
  const upstream = useBackend(t, () => responses.shift()!)
  const response = await complete(request(challengeAnswer))
  assert.deepEqual(await result(response), {
    status: 200,
    body: { result: "authenticated" },
  })
  const [completion, options] = upstream.mock.calls[0]!.arguments as [
    URL,
    RequestInit,
  ]
  assert.equal(String(completion), backend + "/v1/auth/signin/complete")
  assert.deepEqual(JSON.parse(String(options.body)), {
    ...challengeAnswer,
    client: "web",
  })
  assert.equal(
    new Headers(options.headers).get("x-wefit-dashboard-key"),
    "test-dashboard-key"
  )
  const [session, lookup] = upstream.mock.calls[1]!.arguments as [
    URL,
    RequestInit,
  ]
  assert.equal(String(session), backend + "/v1/auth/web-session")
  assert.equal(
    new Headers(lookup.headers).get("authorization"),
    "WebSession " + sessionHandle
  )
  assert.match(
    response.headers.get("set-cookie")!,
    new RegExp("__Host-wefit_admin=" + sessionHandle + ";")
  )
  assert.match(
    response.headers.get("set-cookie")!,
    /Path=\/;.*Secure.*HttpOnly.*SameSite=strict/i
  )
})

test("configured password signin completes the same web challenge and sets the staff cookie", async (t) => {
  setDashboardKey(t, "test-dashboard-key")
  const answer = { step: "totp", flow_id: handle, code: "012345" }
  const responses = [
    Response.json({ step: "totp", flow_id: handle }),
    issuedSession(),
    Response.json({ staff: true }),
  ]
  const upstream = useBackend(t, () => responses.shift()!)
  assert.deepEqual(await result(await POST(request(password))), {
    status: 200,
    body: { result: "code_required", flow_id: handle },
  })
  const completed = await complete(request(answer))
  assert.deepEqual(await result(completed), {
    status: 200,
    body: { result: "authenticated" },
  })
  assert.match(
    completed.headers.get("set-cookie")!,
    /__Host-wefit_admin=.*Secure.*HttpOnly/i
  )
  assert.equal(upstream.mock.callCount(), 3)
  for (const [index, expected, path] of [
    [0, password, "/v1/auth/signin"],
    [1, answer, "/v1/auth/signin/complete"],
  ] as const) {
    const [url, options] = upstream.mock.calls[index]!.arguments as [
      URL,
      RequestInit,
    ]
    assert.equal(String(url), backend + path)
    assert.equal(
      new Headers(options.headers).get("x-wefit-dashboard-key"),
      "test-dashboard-key"
    )
    assert.deepEqual(JSON.parse(String(options.body)), {
      ...expected,
      client: "web",
    })
  }
})

test("without the dashboard key, completion stays closed and sends nothing to Core", async (t) => {
  setDashboardKey(t, undefined)
  const upstream = useBackend(t, () => issuedSession())
  const response = await complete(request(challengeAnswer))
  assert.equal(response.status, 503)
  assert.equal(response.headers.get("set-cookie"), null)
  assert.equal(upstream.mock.callCount(), 0)
})

test("malformed completion bodies are rejected at the Admin boundary", async () => {
  assert.equal(
    (await complete(request({ ...challengeAnswer, flow_id: "invalid" })))
      .status,
    422
  )
  assert.equal(
    (await complete(request({ step: "totp", flow_id: handle, code: 123456 })))
      .status,
    422
  )
  assert.equal(
    (
      await complete(
        request(challengeAnswer, { origin: "https://other.example" })
      )
    ).status,
    403
  )
})

for (const [label, responses, status, error] of [
  [
    "restricted staff access",
    [issuedSession(), Response.json({ staff: false })],
    403,
    "no_staff_access",
  ],
  [
    "forbidden staff access",
    [issuedSession(), new Response(null, { status: 403 })],
    403,
    "no_staff_access",
  ],
  [
    "revoked session",
    [issuedSession(), new Response(null, { status: 401 })],
    401,
    "rejected",
  ],
  ["expired at issuance", [issuedSession(-10)], 401, "rejected"],
  [
    "verifier unavailable",
    [issuedSession(), new Response(null, { status: 503 })],
    503,
    "unavailable",
  ],
  [
    "upstream native credentials",
    [
      Response.json({
        step: "authenticated",
        access_token: "example",
        refresh_handle: handle,
      }),
    ],
    503,
    "unavailable",
  ],
] as const) {
  test("completion creates no cookie for " + label, async (t) => {
    setDashboardKey(t, "test-dashboard-key")
    const replies = [...responses]
    useBackend(t, () => replies.shift()!)
    const response = await complete(request(challengeAnswer))
    assert.deepEqual(await result(response), { status, body: { error } })
    assert.equal(response.headers.get("set-cookie"), null)
  })
}

test("the Core session check rejects malformed handles before forwarding", async (t) => {
  setDashboardKey(t, "test-dashboard-key")
  const upstream = useBackend(t, () => Response.json({ staff: true }))
  assert.equal(await verifyAdminSession("bad-handle"), "session_expired")
  assert.equal(upstream.mock.callCount(), 0)
})
