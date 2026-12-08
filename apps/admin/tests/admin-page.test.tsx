import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mock, test, type TestContext } from "node:test"

import { renderToStaticMarkup } from "react-dom/server"

import type { Overview } from "../lib/overview-contract"

const serverOnly = { cache: false, exports: {} }
mock.module("server-only", serverOnly)
const session = "S".repeat(43)
const cookie = mock.fn(() => ({ value: session }))
const pathname = mock.fn(() => "/")
mock.module("next/headers", {
  namedExports: { cookies: async () => ({ get: cookie }) },
})

const nodeRequire = createRequire(import.meta.url)
for (const name of ["next/image", "next/link"]) {
  mock.module(name, { cache: false, defaultExport: nodeRequire(name).default })
}
mock.module("next/navigation", {
  namedExports: {
    usePathname: pathname,
    redirect: (path: string) => {
      throw new Error("Redirect to " + path)
    },
    useRouter: () => ({ refresh() {} }),
  },
})

const { default: Page } = await import("../app/(dashboard)/page")
const { default: DashboardLoading } = await import("../app/(dashboard)/loading")
const { default: DashboardLayout } = await import("../app/(dashboard)/layout")
const { default: NotFound } = await import("../app/not-found")
const { default: WaitlistsPage } =
  await import("../app/(dashboard)/waitlists/page")
const { POST: waitlistsRequest } = await import("../app/api/waitlists/route")
const { default: ProfilePage } = await import("../app/profile/page")
const { POST: signout } = await import("../app/api/signout/route")
const { NextRequest } = await import("next/server")

const userId = "01a2331f-17d2-70e2-9306-6dffeb534a4f"
const fixture = {
  generated_at: "2026-12-05T14:00:00Z",
  timezone: "Africa/Lagos",
  viewer: { name: "WeFit Operator", role: "Super Admin" },
}
const waitlist = {
  daily_joins: { value: 34, change_pct: 8 },
  total: { value: 1284, change_pct: 0 },
  trend: [{ start: "2026-12-05", count: 34 }],
  recent: [
    {
      id: "wl",
      full_name: "Test Operator",
      whatsapp_masked: "+234 ••• ••• 0182",
      whatsapp_number: "+2348012340182",
    },
  ],
}
const members = {
  daily_signups: { value: 21, change_pct: -5 },
  total_signups: { value: 862, change_pct: null },
  daily_subscriptions: null,
  subscribed_members: { value: 214, change_pct: 6 },
  trend: [],
  recent: [
    {
      id: "recent",
      email: "fixture@example.com",
      joined_at: "2026-12-05T13:27:00Z",
    },
  ],
}

function setupBackend(
  t: TestContext,
  reply: (url: URL, options: RequestInit) => Response,
  key = "fixture-key"
) {
  const saved = {
    backend: process.env.BACKEND_BASE_URL,
    key: process.env.WEFIT_DASHBOARD_KEY,
  }
  process.env.BACKEND_BASE_URL = "https://api.example.test"
  process.env.WEFIT_DASHBOARD_KEY = key
  t.after(() => {
    if (saved.backend === undefined) delete process.env.BACKEND_BASE_URL
    else process.env.BACKEND_BASE_URL = saved.backend
    if (saved.key === undefined) delete process.env.WEFIT_DASHBOARD_KEY
    else process.env.WEFIT_DASHBOARD_KEY = saved.key
  })
  return t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, options: RequestInit) => reply(url, options)
  )
}

async function overview(
  query: Record<string, string | string[] | undefined> = {}
) {
  return renderToStaticMarkup(
    await Page({ searchParams: Promise.resolve(query) })
  )
}

test("the prefetched dashboard shell keeps navigation and contains no private data", () => {
  const renderLoading = () =>
    renderToStaticMarkup(
      <DashboardLayout>
        <DashboardLoading />
      </DashboardLayout>
    )
  const overviewLoading = renderLoading()
  assert.match(overviewLoading, /Loading Overview…/)
  assert.match(overviewLoading, /href="\/waitlists"/)
  pathname.mock.mockImplementationOnce(() => "/waitlists")
  const waitlistLoading = renderLoading()
  assert.match(waitlistLoading, /Loading Waitlist…/)
  assert.doesNotMatch(waitlistLoading, /WhatsApp number|Joined today/)
})

test("Overview reads permitted metrics and the verified viewer independently", async (t) => {
  const backend = setupBackend(t, (url) =>
    url.pathname === "/v1/overview"
      ? Response.json({ ...fixture, waitlist })
      : Response.json({
          staff: true,
          viewer: {
            user_id: userId,
            email: "tijani@example.com",
            role: "Super Admin",
          },
        })
  )
  const html = await overview({
    waitlist_period: "weekly",
    members_period: ["invalid"],
  })
  assert.match(html, /<main\b[^>]*\bid="main-content"/)
  assert.match(html, /<h1\b[^>]*>Overview<\/h1>/)
  assert.doesNotMatch(html, /font-family:Arial/)
  assert.match(html, /class="[^"]*font-heading[^"]*">1,284<\/span>/)
  assert.doesNotMatch(html, /data-slot="pulse-divider"/)
  assert.match(html, /data-slot="overview-header-glow"/)
  assert.doesNotMatch(html, /data-slot="overview-glow"/)
  assert.doesNotMatch(html, /data-slot="overview-bottom-glow"/)
  assert.match(html, /1,284/)
  assert.match(html, /Test Operator/)
  assert.match(html, /\+2348012340182/)
  assert.doesNotMatch(html, /•••/)
  assert.doesNotMatch(html, /Recent member signups/)
  assert.match(html, /data-slot="avatar-fallback"[^>]*>T<\/div>/)
  assert.equal(backend.mock.callCount(), 2)
  const overviewRequest = backend.mock.calls.find(
    ({ arguments: [url] }) =>
      url instanceof URL && url.pathname === "/v1/overview"
  )!
  const [url, options] = overviewRequest.arguments as [URL, RequestInit]
  assert.equal(
    url.href,
    "https://api.example.test/v1/overview?waitlist_period=weekly&members_period=daily"
  )
  assert.equal(
    new Headers(options.headers).get("authorization"),
    "WebSession " + session
  )
  assert.equal(
    new Headers(options.headers).get("x-wefit-dashboard-key"),
    "fixture-key"
  )
  assert.equal(options.cache, "no-store")
})

test("Overview shows member dates in WAT and displays zero for null subscription metrics", async (t) => {
  let subscriptions: Pick<
    NonNullable<Overview["members"]>,
    "daily_subscriptions" | "subscribed_members"
  > = { daily_subscriptions: null, subscribed_members: null }
  setupBackend(t, () =>
    Response.json({
      ...fixture,
      members: { ...members, ...subscriptions },
      notifications: { unread_count: 1, recent: [] },
    })
  )
  const html = await overview({ members_period: "yearly" })
  assert.match(html, /Recent member signups/)
  assert.match(html, /fixture@example.com/)
  assert.match(html, /2:27 pm/)
  assert.match(html, /5th, Saturday, 2026/)
  assert.match(html, /Daily subscriptions<\/span>.*?>0<\/span>/)
  assert.match(html, /Subscribed members<\/span>.*?>0<\/span>/)
  assert.doesNotMatch(html, /aria-label="Unavailable"/)
  assert.match(html, /Down/)
  assert.doesNotMatch(html, /Recent waitlist signups/)
  subscriptions = {
    daily_subscriptions: { value: 6, change_pct: null },
    subscribed_members: { value: 214, change_pct: 6 },
  }
  assert.match(await overview(), /Daily subscriptions<\/span>.*?>6<\/span>/)
})

test("Overview formats an independently selected member trend", async (t) => {
  setupBackend(t, () =>
    Response.json({
      ...fixture,
      members: { ...members, trend: [{ start: "2026-12-01", count: 21 }] },
    })
  )
  const html = await overview({ members_period: "monthly" })
  assert.match(html, /Dec 26, 21 signups/)
  assert.match(html, /members_period=yearly/)
  assert.doesNotMatch(html, /Waitlist signups/)
})

test("authorized empty lists are distinct from aggregate-only access", async (t) => {
  let canReadContacts = true
  setupBackend(t, () =>
    Response.json({
      ...fixture,
      waitlist: { ...waitlist, recent: canReadContacts ? [] : undefined },
      members: { ...members, recent: undefined },
    })
  )
  const authorized = await overview()
  assert.match(authorized, /No recent signups/)
  assert.doesNotMatch(authorized, /Recent member signups/)
  canReadContacts = false
  const aggregate = await overview()
  assert.doesNotMatch(aggregate, /Recent waitlist signups/)
  assert.match(aggregate, /Daily waitlist joins/)
})

test("the overview distinguishes a permission-filtered response and an unavailable endpoint", async (t) => {
  let status = 200
  setupBackend(t, () => Response.json(fixture, { status }))
  const restricted = await overview()
  assert.match(restricted, /No overview data is available for your role/)
  assert.doesNotMatch(
    restricted,
    /Daily waitlist joins|Member signups|Recent waitlist signups/
  )
  status = 503
  const unavailable = await overview()
  assert.match(unavailable, /Overview data is currently unavailable/)
  const headings = [
    "Daily waitlist joins",
    "Subscribed members",
    "Waitlist signups",
    "Member signups",
    "Recent waitlist signups",
    "Recent member signups",
  ]
  let position = 0
  for (const heading of headings) {
    const next = unavailable.indexOf(heading, position)
    assert.ok(next >= position, heading)
    position = next + heading.length
  }
  assert.equal(unavailable.match(/aria-label="Unavailable"/g)?.length, 6)
  assert.doesNotMatch(
    unavailable,
    /No signups in this period|No recent signups/
  )
})

test("a missing Overview endpoint keeps both controls and the verified avatar", async (t) => {
  setupBackend(t, (url) =>
    url.pathname === "/v1/overview"
      ? new Response(null, { status: 503 })
      : Response.json({
          staff: true,
          viewer: {
            user_id: userId,
            email: "tijani@example.com",
            role: "Super Admin",
          },
        })
  )
  const html = await overview()
  assert.match(html, /Overview data is currently unavailable/)
  assert.match(html, /href="\/waitlists"/)
  assert.doesNotMatch(html, /href="\/(users|admins)"/)
  for (const label of ["Users", "Admins"]) {
    assert.match(
      html,
      new RegExp(`role="link" aria-disabled="true" aria-label="${label}"`)
    )
  }
  assert.match(html, /aria-label="Notifications"/)
  assert.match(html, /aria-label="Account menu"/)
  assert.doesNotMatch(html, />Super Admin</)
  assert.match(html, /data-slot="avatar-fallback"[^>]*>T<\/div>/)
  assert.doesNotMatch(html, /tijani@example\.com/)
})

test("Profile reads the signed-in staff account and shared notifications", async (t) => {
  let staff = true
  const backend = setupBackend(t, (url) => {
    if (url.pathname === "/v1/overview") {
      return Response.json({
        ...fixture,
        notifications: { unread_count: 1, recent: [] },
      })
    }
    return Response.json({
      staff,
      viewer: {
        user_id: userId,
        email: "tijani@example.com",
        role: "Super Admin",
      },
    })
  })
  const html = renderToStaticMarkup(await ProfilePage())
  assert.match(html, /<h1\b[^>]*>Profile<\/h1>/)
  assert.doesNotMatch(html, /data-slot="pulse-divider"/)
  assert.match(html, /tijani@example\.com/)
  assert.match(html, /User ID/)
  assert.ok(html.includes(userId))
  const request = backend.mock.calls[0]?.arguments[0]
  assert.ok(request instanceof URL)
  assert.equal(request.pathname, "/v1/auth/web-session")
  assert.equal(request.search, "?include_viewer=true")
  assert.match(html, /Notifications, 1 unread/)
  assert.equal(backend.mock.callCount(), 2)

  staff = false
  const unavailable = renderToStaticMarkup(await ProfilePage())
  assert.match(unavailable, /Profile details are currently unavailable/)
  assert.doesNotMatch(unavailable, /tijani@example\.com/)
})

test("a malformed response with a full WhatsApp number is withheld", async (t) => {
  setupBackend(t, () =>
    Response.json({
      ...fixture,
      waitlist: {
        ...waitlist,
        recent: [{ ...waitlist.recent[0], whatsapp_masked: "+2348000000182" }],
      },
    })
  )
  const html = await overview()
  assert.match(html, /Overview data is currently unavailable/)
  assert.doesNotMatch(html, /8000000182/)
})

test("the overview does not contact Core without the dashboard key", async (t) => {
  const backend = setupBackend(t, () => Response.json(fixture), "")
  assert.match(await overview(), /Overview data is currently unavailable/)
  assert.equal(backend.mock.callCount(), 0)
})

test("Core rejecting the session sends the viewer to signin", async (t) => {
  setupBackend(t, () => new Response(null, { status: 401 }))
  await assert.rejects(overview(), /Redirect to \/signin/)
})

test("a missing session sends the viewer to signin without a data request", async (t) => {
  cookie.mock.mockImplementationOnce(() => ({ value: "" }))
  const backend = setupBackend(t, () => Response.json(fixture))
  await assert.rejects(overview(), /Redirect to \/signin/)
  assert.equal(backend.mock.callCount(), 0)
})

const app = "https://admin.example.test"
function signoutRequest({ origin = app, cookie = session } = {}) {
  return new NextRequest(app + "/api/signout", {
    method: "POST",
    headers: { origin, cookie: "__Host-wefit_admin=" + cookie },
  })
}

for (const [status, error, expectedStatus] of [
  [204, null, 204],
  [401, "session_expired", 204],
  [401, "dashboard_client_rejected", 503],
  [503, "authentication_unavailable", 503],
  [200, null, 503],
] as const) {
  test("sign out handles Core response " + (error ?? status), async (t) => {
    const backend = setupBackend(t, () =>
      error
        ? Response.json({ error }, { status })
        : new Response(null, { status })
    )
    const response = await signout(signoutRequest())
    const [url, options] = backend.mock.calls[0]!.arguments as [
      URL,
      RequestInit,
    ]
    assert.equal(url.pathname, "/v1/auth/web-session/signout")
    assert.equal(options.method, "POST")
    assert.equal(
      new Headers(options.headers).get("x-wefit-dashboard-key"),
      "fixture-key"
    )
    assert.equal(
      new Headers(options.headers).get("authorization"),
      "WebSession " + session
    )
    assert.equal(response.status, expectedStatus)
    assert.equal(response.headers.get("cache-control"), "no-store")
    if (expectedStatus === 503)
      assert.equal(response.headers.get("set-cookie"), null)
    else
      assert.match(
        response.headers.get("set-cookie") ?? "",
        /__Host-wefit_admin=;.*Max-Age=0/
      )
  })
}

test("sign out never calls Core for invalid input or configuration", async (t) => {
  const backend = setupBackend(t, () => new Response(null, { status: 204 }))
  assert.equal(
    (await signout(signoutRequest({ origin: "https://other.example.test" })))
      .status,
    403
  )
  const expired = await signout(signoutRequest({ cookie: "invalid" }))
  assert.equal(expired.status, 401)
  assert.match(
    expired.headers.get("set-cookie") ?? "",
    /__Host-wefit_admin=;.*Max-Age=0/
  )
  const signedOut = await signout(
    new NextRequest(app + "/api/signout", {
      method: "POST",
      headers: { origin: app },
    })
  )
  assert.equal(signedOut.status, 401)
  process.env.WEFIT_DASHBOARD_KEY = ""
  assert.equal((await signout(signoutRequest())).status, 503)
  assert.equal(backend.mock.callCount(), 0)
})

const waitlistId = "019a0313-2953-7000-8000-000000000001"
const waitlistRow = {
  id: waitlistId,
  status: "confirmed",
  full_name: "Adebayo Ajayi",
  email: "adebayo@example.com",
  whatsapp_number: "+2348012340182",
  wellness_goal: "Build a consistent exercise routine.",
  created_at: 1796477220,
  revision: 1,
}

test("Waitlist uses the shared shell and renders full numbers with the drawer closed", async (t) => {
  const backend = setupBackend(t, (url) => {
    switch (url.pathname) {
      case "/v1/overview":
        return Response.json({ ...fixture, waitlist })
      case "/v1/auth/web-session":
        return Response.json({
          staff: true,
          viewer: {
            user_id: userId,
            email: "staff@example.com",
            role: "Super Admin",
          },
        })
      case `/v1/staff/${userId}`:
        return Response.json({
          permissions: [
            "waitlist.read",
            "waitlist.admit",
            "waitlist.manage",
            "waitlist.delete",
          ],
        })
      default:
        return Response.json({ items: [waitlistRow], next_cursor: null })
    }
  })
  const html = renderToStaticMarkup(await WaitlistsPage())
  const chrome = (markup: string) => [
    markup.match(/<[^>]*data-slot="overview-header-glow"[^>]*>/)?.[0],
    markup.match(/<[^>]*id="overview-sidebar"[^>]*>/)?.[0],
  ]
  const overviewChrome = chrome(await overview())
  assert.ok(overviewChrome.every(Boolean))
  assert.deepEqual(chrome(html), overviewChrome)
  assert.deepEqual(
    chrome(renderToStaticMarkup(await ProfilePage())),
    overviewChrome
  )
  assert.match(html, /data-slot="overview-header-glow"/)
  assert.doesNotMatch(html, /data-slot="pulse-divider"/)
  assert.match(html, /aria-current="page"[^>]*href="\/waitlists"/)
  assert.doesNotMatch(html, /Super Admin/)
  assert.match(html, /Joined today/)
  assert.match(html, /Awaiting group/)
  assert.match(html, /\+2348012340182/)
  assert.doesNotMatch(
    html,
    /•••|Waitlist entry|Mark as joined|Edit details|Delete entry/
  )
  const request = backend.mock.calls.find(
    ({ arguments: [url] }) =>
      url instanceof URL && url.pathname === "/v1/waitlist"
  )!
  const [url, options] = request.arguments as [URL, RequestInit]
  assert.equal(url.searchParams.get("limit"), "20")
  assert.equal(options.cache, "no-store")
})

test("Waitlist skips the extra staff request when Core supplies admission permissions", async (t) => {
  const backend = setupBackend(t, (url) => {
    if (url.pathname === "/v1/overview") return Response.json(fixture)
    if (url.pathname === "/v1/auth/web-session") {
      return Response.json({
        staff: true,
        viewer: { user_id: userId, email: "staff@example.com", role: "Staff" },
      })
    }
    return Response.json({
      items: [waitlistRow],
      next_cursor: null,
      can_admit: false,
    })
  })
  assert.match(renderToStaticMarkup(await WaitlistsPage()), /Adebayo Ajayi/)
  assert.equal(backend.mock.callCount(), 3)
})

test("Waitlist handles read denial, unavailable metrics, and expired sessions", async (t) => {
  let status = 403
  let showOverview = true
  setupBackend(t, (url) => {
    if (url.pathname === "/v1/overview" && showOverview)
      return Response.json(fixture)
    if (url.pathname === "/v1/auth/web-session")
      return Response.json({ staff: true })
    return Response.json({}, { status })
  })
  const forbidden = renderToStaticMarkup(await WaitlistsPage())
  assert.match(forbidden, /You don’t have access/)
  assert.doesNotMatch(forbidden, /Super Admin/)
  assert.doesNotMatch(forbidden, /Delete entry/)
  status = 503
  showOverview = false
  assert.match(
    renderToStaticMarkup(await WaitlistsPage()),
    /currently unavailable/
  )
  status = 401
  await assert.rejects(WaitlistsPage(), /Redirect to \/signin/)
})

function waitlistPost(body: unknown, origin = "https://admin.example.test") {
  return new Request("https://admin.example.test/api/waitlists", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(body),
  })
}

test("Waitlist requests check origin, input, session, and revision before writes", async (t) => {
  const backend = setupBackend(t, (url, options) => {
    assert.equal(url.pathname, `/v1/waitlist/${waitlistId}`)
    assert.equal(options.method, "PATCH")
    assert.equal(new Headers(options.headers).get("If-Match"), '"1"')
    assert.deepEqual(JSON.parse(String(options.body)), {
      status: "joined_group",
    })
    return Response.json({
      ...waitlistRow,
      status: "joined_group",
      revision: 2,
    })
  })
  const body = {
    action: "patch",
    id: waitlistId,
    revision: 1,
    change: { status: "joined_group" },
  }
  assert.equal(
    (
      await waitlistsRequest(
        waitlistPost(body, "https://different.example.test")
      )
    ).status,
    403
  )
  assert.equal(
    (await waitlistsRequest(waitlistPost({ ...body, revision: -1 }))).status,
    422
  )
  cookie.mock.mockImplementationOnce(() => ({ value: "invalid" }))
  assert.equal((await waitlistsRequest(waitlistPost(body))).status, 401)
  assert.equal(backend.mock.callCount(), 0)
  const reply = await waitlistsRequest(waitlistPost(body))
  assert.equal(reply.status, 200)
  assert.equal(reply.headers.get("cache-control"), "no-store")
  assert.equal(reply.headers.get("etag"), '"2"')
  assert.equal((await reply.json()).revision, 2)
})

test("Waitlist forwards combined patches and preserves the missing-revision response", async (t) => {
  const change = {
    status: "joined_group",
    full_name: "Adebayo Ajayi",
    wellness_goal: "Build a consistent exercise routine.",
  }
  const backend = setupBackend(t, (url, options) => {
    assert.equal(url.pathname, `/v1/waitlist/${waitlistId}`)
    assert.equal(options.method, "PATCH")
    const headers = new Headers(options.headers)
    assert.equal(headers.get("Authorization"), "WebSession " + session)
    assert.equal(headers.get("X-WeFit-Dashboard-Key"), "fixture-key")
    assert.equal(headers.get("If-Match"), '"1"')
    assert.deepEqual(JSON.parse(String(options.body)), change)
    return Response.json({ error: "revision_required" }, { status: 428 })
  })
  const reply = await waitlistsRequest(
    waitlistPost({ action: "patch", id: waitlistId, revision: 1, change })
  )
  assert.equal(reply.status, 428)
  assert.deepEqual(await reply.json(), { error: "revision_required" })
  assert.equal(backend.mock.callCount(), 1)
})

test("Waitlist passes filters and cursors to Core and returns known operational errors", async (t) => {
  let upstream = Response.json({ items: [], next_cursor: null })
  setupBackend(t, (url) => {
    assert.equal(url.pathname, "/v1/waitlist")
    assert.equal(url.searchParams.get("status"), "confirmed")
    assert.equal(url.searchParams.get("cursor"), "cursor")
    return upstream.clone()
  })
  const body = { action: "list", status: "confirmed", cursor: "cursor" }
  assert.deepEqual(await (await waitlistsRequest(waitlistPost(body))).json(), {
    items: [],
    next_cursor: null,
  })
  upstream = Response.json({ error: "revision_conflict" }, { status: 412 })
  const stale = await waitlistsRequest(waitlistPost(body))
  assert.equal(stale.status, 412)
  assert.deepEqual(await stale.json(), { error: "revision_conflict" })
})

test("Waitlist deletion binds step-up to the entry and keeps the action grant on the server", async (t) => {
  const flow = "F".repeat(43)
  const grant = "A".repeat(43)
  setupBackend(t, (url, options) => {
    const headers = new Headers(options.headers)
    const body = JSON.parse(String(options.body ?? "{}"))
    if (url.pathname === "/v1/auth/stepup") {
      assert.deepEqual(body, {
        method: "password_totp",
        operation: { action: "delete_waitlist_entry", entry_id: waitlistId },
      })
      return Response.json({ step: "password", flow_id: flow })
    }
    if (url.pathname === "/v1/auth/stepup/complete") {
      assert.equal(body.flow_id, flow)
      return Response.json(
        body.step === "password" ? { step: "totp", flow_id: flow } : { grant }
      )
    }
    assert.equal(url.pathname, `/v1/waitlist/${waitlistId}`)
    assert.equal(options.method, "DELETE")
    assert.equal(headers.get("If-Match"), '"1"')
    assert.equal(headers.get("X-WeFit-Action-Grant"), grant)
    return new Response(null, { status: 204 })
  })
  const starting = {
    action: "start_delete",
    id: waitlistId,
    method: "password_totp",
  }
  assert.deepEqual(
    await (await waitlistsRequest(waitlistPost(starting))).json(),
    { step: "password", flow_id: flow }
  )
  const confirming = { action: "confirm_delete", id: waitlistId, revision: 1 }
  const first = await waitlistsRequest(
    waitlistPost({
      ...confirming,
      answer: { step: "password", flow_id: flow, password: "test-value" },
    })
  )
  assert.deepEqual(await first.json(), { step: "totp", flow_id: flow })
  const last = await waitlistsRequest(
    waitlistPost({
      ...confirming,
      answer: { step: "totp", flow_id: flow, code: "123456" },
    })
  )
  assert.deepEqual(await last.json(), { deleted: true })
})

test("Waitlist only confirms deletion when Core returns 204", async (t) => {
  setupBackend(t, (_url, options) => {
    if (options.method === "DELETE") return Response.json({ accepted: true })
    return Response.json({ grant: "A".repeat(43) })
  })
  const reply = await waitlistsRequest(
    waitlistPost({
      action: "confirm_delete",
      id: waitlistId,
      revision: 1,
      answer: { step: "totp", flow_id: "F".repeat(43), code: "123456" },
    })
  )
  assert.equal(reply.status, 503)
  assert.deepEqual(await reply.json(), { error: "unavailable" })
})

test("Waitlist preserves safe fallbacks when Core configuration or staff permissions are unavailable", async (t) => {
  const backend = setupBackend(t, (url) => {
    if (url.pathname === "/v1/auth/web-session") {
      return Response.json({
        staff: true,
        viewer: {
          email: "reader@example.com",
          user_id: userId,
          role: "Reader",
        },
      })
    }
    if (url.pathname === "/v1/staff/" + userId)
      return Response.json({}, { status: 503 })
    if (url.pathname === "/v1/overview") return Response.json(fixture)
    return Response.json({ items: [waitlistRow], next_cursor: null })
  })
  const view = renderToStaticMarkup(await WaitlistsPage())
  assert.match(view, /View Adebayo Ajayi/)
  assert.doesNotMatch(view, /Edit details/)
  const initialCalls = backend.mock.callCount()
  delete process.env.WEFIT_DASHBOARD_KEY
  assert.match(
    renderToStaticMarkup(await WaitlistsPage()),
    /currently unavailable/
  )
  assert.equal(backend.mock.callCount(), initialCalls)
})

test("Waitlist sends an expired list session to sign-in even when viewer and Overview succeed", async (t) => {
  setupBackend(t, (url) => {
    if (url.pathname === "/v1/overview") return Response.json(fixture)
    if (url.pathname === "/v1/auth/web-session")
      return Response.json({ staff: true })
    return Response.json({ error: "session_expired" }, { status: 401 })
  })
  await assert.rejects(WaitlistsPage(), /Redirect to \/signin/)
})

test("Overview with an older Core response omits the masked number", async (t) => {
  setupBackend(t, () =>
    Response.json({
      ...fixture,
      waitlist: {
        ...waitlist,
        recent: [
          {
            id: "wl",
            full_name: "Test Operator",
            whatsapp_masked: "+234 ••• ••• 0182",
          },
        ],
      },
    })
  )
  const html = await overview()
  assert.match(html, /Test Operator/)
  assert.match(html, />Unavailable</)
  assert.doesNotMatch(html, /•••/)
})

test("a verified super admin can admit entries when the older Core staff context route is unavailable", async (t) => {
  const { getWaitlistPermissions } = await import("../lib/server/waitlists")
  setupBackend(t, () =>
    Response.json({ error: "unavailable" }, { status: 503 })
  )
  assert.deepEqual(await getWaitlistPermissions(session, userId, true), {
    admit: true,
    manage: false,
    delete: false,
  })
})

test("an explicit staff-context refusal still hides admission for a previously verified super admin", async (t) => {
  const { getWaitlistPermissions } = await import("../lib/server/waitlists")
  setupBackend(t, () => Response.json({ error: "forbidden" }, { status: 403 }))
  assert.equal(
    (await getWaitlistPermissions(session, userId, true)).admit,
    false
  )
})

test("missing viewer information leaves the admission permission unknown", async (t) => {
  const { getWaitlistPermissions } = await import("../lib/server/waitlists")
  const backend = setupBackend(t, () =>
    Response.json({ error: "unavailable" }, { status: 503 })
  )
  assert.deepEqual(await getWaitlistPermissions(session), {
    admit: null,
    manage: false,
    delete: false,
  })
  assert.equal(backend.mock.callCount(), 0)
})

const { POST: reauthenticationRequest } =
  await import("../app/api/reauthenticate/route")

function reauthenticationPost(
  input: unknown,
  origin = "https://admin.example.test"
) {
  return new Request("https://admin.example.test/api/reauthenticate", {
    method: "POST",
    headers: { origin, "content-type": "application/json" },
    body: JSON.stringify(input),
  })
}

test("reauthentication forwards only the chosen proof and the opaque web session", async (t) => {
  const prefix = "/v1/auth/web-session/reauthenticate"
  const credential = {
    id: "key",
    rawId: "key",
    type: "public-key",
    response: {
      clientDataJSON: "data",
      authenticatorData: "auth",
      signature: "sig",
    },
    clientExtensionResults: {},
  }
  const cases = [
    [
      { action: "methods" },
      "",
      undefined,
      { methods: ["passkey", "totp", "password_totp"] },
    ],
    [
      { action: "passkey" },
      "",
      { method: "passkey" },
      {
        step: "assert_passkey",
        flow_id: session,
        public_key: { challenge: "test" },
      },
    ],
    [
      { action: "verify_passkey", flow_id: session, credential },
      "/complete",
      { step: "passkey", flow_id: session, credential },
      { result: "reauthenticated" },
    ],
    [
      { action: "verify_totp", code: "012345" },
      "/complete",
      { step: "totp", code: "012345" },
      { result: "reauthenticated" },
    ],
    [
      { action: "password_totp" },
      "",
      { method: "password_totp" },
      { step: "password", flow_id: session },
    ],
    [
      {
        action: "verify_password",
        flow_id: session,
        password: "Str0ng!Password1",
      },
      "/complete",
      { step: "password", flow_id: session, password: "Str0ng!Password1" },
      { step: "totp", flow_id: session },
    ],
    [
      { action: "verify_authenticator", flow_id: session, code: "012345" },
      "/complete",
      { step: "authenticator", flow_id: session, code: "012345" },
      { result: "reauthenticated" },
    ],
    [
      { action: "setup_totp" },
      "/totp-setup",
      { step: "start" },
      { secret: "A".repeat(32) },
    ],
    [
      { action: "confirm_totp", code: "012345" },
      "/totp-setup",
      { step: "confirm", code: "012345" },
      { result: "enabled" },
    ],
  ] as const
  let index = 0
  setupBackend(t, (url, options) => {
    const [, suffix, body, reply] = cases[index++]!
    assert.equal(url.pathname, prefix + suffix)
    assert.equal(options.method, body ? "POST" : "GET")
    const forwarded: unknown =
      options.body === undefined ? undefined : JSON.parse(String(options.body))
    assert.deepEqual(forwarded, body)
    assert.equal(options.cache, "no-store")
    const headers = new Headers(options.headers)
    assert.equal(headers.get("Authorization"), "WebSession " + session)
    assert.ok(headers.get("X-WeFit-Dashboard-Key"))
    return Response.json(reply)
  })
  for (const [request, , , expected] of cases) {
    const reply = await reauthenticationRequest(reauthenticationPost(request))
    assert.equal(reply.status, 200)
    assert.equal(reply.headers.get("Cache-Control"), "no-store")
    assert.equal(reply.headers.get("Set-Cookie"), null)
    assert.deepEqual(await reply.json(), expected)
  }
  assert.equal(index, cases.length)
})

test("reauthentication rejects cross-origin proof, extra credentials, and missing session or server key", async (t) => {
  const upstream = setupBackend(t, () =>
    Response.json({ result: "reauthenticated" })
  )
  const code = { action: "verify_totp", code: "012345" }
  assert.equal(
    (
      await reauthenticationRequest(
        reauthenticationPost(code, "https://elsewhere.test")
      )
    ).status,
    403
  )
  assert.equal(
    (
      await reauthenticationRequest(
        reauthenticationPost({ ...code, password: "unexpected" })
      )
    ).status,
    422
  )
  cookie.mock.mockImplementationOnce(() => ({ value: "invalid" }))
  assert.equal(
    (await reauthenticationRequest(reauthenticationPost(code))).status,
    401
  )
  delete process.env.WEFIT_DASHBOARD_KEY
  assert.equal(
    (await reauthenticationRequest(reauthenticationPost(code))).status,
    503
  )
  assert.equal(upstream.mock.callCount(), 0)
})

test("reauthentication preserves recognized refusals and suppresses unexpected upstream output", async (t) => {
  let upstream = Response.json(
    { error: "rate_limited" },
    { status: 429, headers: { "Retry-After": "20" } }
  )
  setupBackend(t, () => upstream)
  const post = () =>
    reauthenticationRequest(reauthenticationPost({ action: "methods" }))
  const limited = await post()
  assert.equal(limited.status, 429)
  assert.equal(limited.headers.get("Retry-After"), "20")
  assert.deepEqual(await limited.json(), { error: "rate_limited" })
  upstream = Response.json({ error: "incorrect_password" }, { status: 401 })
  const wrong = await post()
  assert.equal(wrong.status, 401)
  assert.deepEqual(await wrong.json(), { error: "incorrect_password" })
  for (const details of [{ error: "internal_detail" }, {}]) {
    upstream = Response.json(details, { status: 500 })
    const unavailable = await post()
    assert.equal(unavailable.status, 503)
    assert.deepEqual(await unavailable.json(), { error: "unavailable" })
  }
  upstream = Response.json({ methods: ["unexpected"] })
  assert.equal((await post()).status, 503)
})

test("an unavailable admin page uses the shared layout and links back to Overview", () => {
  const html = renderToStaticMarkup(NotFound())
  assert.match(html, /<h1\b[^>]*>Page not found<\/h1>/)
  assert.match(html, /<a\b[^>]*href="\/"[^>]*>Back to Overview<\/a>/)
})
