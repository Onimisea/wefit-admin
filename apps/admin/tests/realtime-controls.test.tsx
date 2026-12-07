import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

import { JSDOM } from "jsdom"

import type { WaitlistEntry, WaitlistPage } from "../lib/waitlist-contract"

const dom = new JSDOM("", {
  url: "http://localhost:3001/waitlists",
  pretendToBeVisual: true,
})
for (const key of [
  "window",
  "self",
  "document",
  "navigator",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLSelectElement",
  "HTMLButtonElement",
  "HTMLFormElement",
  "SVGElement",
  "Element",
  "Node",
  "NodeFilter",
  "MutationObserver",
  "Event",
  "FocusEvent",
  "MouseEvent",
  "KeyboardEvent",
  "requestAnimationFrame",
  "cancelAnimationFrame",
  "getComputedStyle",
  "CustomEvent",
  "FormData",
] as const) {
  Object.defineProperty(globalThis, key, {
    value: dom.window[key],
    configurable: true,
    writable: true,
  })
}

Object.defineProperty(globalThis, "CSS", {
  value: { escape: (value: string) => value },
})
Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
  value: true,
  configurable: true,
  writable: true,
})
dom.window.matchMedia = (media) => ({
  matches: media === "(prefers-reduced-motion: reduce)",
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => true,
})
dom.window.HTMLElement.prototype.scrollTo = () => {}

const refresh = mock.fn()
let announce: () => void = () => {}
let stopped = 0
let listening = 0
const router = { refresh }
mock.module("next/navigation", {
  namedExports: { useRouter: () => router },
})
const connect = (onChange: () => void) => {
  listening++
  announce = onChange
  return Promise.resolve(() => {
    stopped++
  })
}

const { act, cleanup, fireEvent, render, screen, waitFor } =
  await import("@testing-library/react")
const { ConnectedRealtimeProvider, RealtimeProvider, useRealtimeChange } =
  await import("../components/realtime/realtime-provider")
const { SignOutProvider } =
  await import("../components/overview/signout-button")
const { ReauthenticationProvider } =
  await import("../components/auth/reauthentication")
const { WaitlistDashboard } =
  await import("../components/waitlists/waitlist-dashboard")

const entry: WaitlistEntry = {
  id: "019a0313-2953-7000-8000-000000000001",
  status: "confirmed",
  revision: 1,
  full_name: "Adebayo Ajayi",
  email: "adebayo@example.com",
  whatsapp_number: "+2348012340182",
  wellness_goal: "Walk regularly",
  created_at: Date.parse("2026-12-05T13:27:00Z") / 1000,
}
const newcomer: WaitlistEntry = {
  ...entry,
  id: "019a0313-2953-7000-8000-000000000003",
  full_name: "Chidi Okafor",
  email: "chidi@example.com",
  whatsapp_number: "+2348012349999",
}
const permissions = { admit: true, manage: true, delete: true }

function list(items: WaitlistEntry[]): WaitlistPage {
  return { items, next_cursor: null }
}

function reset(t: TestContext) {
  refresh.mock.resetCalls()
  listening = 0
  stopped = 0
  t.after(cleanup)
}

function Probe({ onChange }: { onChange: () => void }) {
  useRealtimeChange(onChange)
  return null
}

test("the provider listens once, refreshes the page and tells listeners about each change", async (t) => {
  reset(t)
  const heard = mock.fn()
  const view = render(
    <ConnectedRealtimeProvider enabled connect={connect}>
      <Probe onChange={heard} />
    </ConnectedRealtimeProvider>
  )
  await waitFor(() => assert.equal(listening, 1))

  act(() => announce())
  assert.equal(refresh.mock.callCount(), 1)
  assert.equal(heard.mock.callCount(), 1)

  view.unmount()
  assert.equal(stopped, 1)
})

test("leaving before the connection is ready stops it as soon as it is", async (t) => {
  reset(t)
  let ready: (stop: () => void) => void = () => {}
  const view = render(
    <ConnectedRealtimeProvider
      enabled
      connect={() =>
        new Promise<() => void>((resolve) => {
          ready = resolve
        })
      }
    >
      {null}
    </ConnectedRealtimeProvider>
  )
  view.unmount()
  ready(() => {
    stopped++
  })
  await waitFor(() => assert.equal(stopped, 1))
})

test("by default the provider loads the realtime client and asks the BFF for a subscription", async (t) => {
  reset(t)
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "forbidden" }, { status: 403 })
  )
  render(<RealtimeProvider enabled>{null}</RealtimeProvider>)
  await waitFor(() => assert.equal(upstream.mock.callCount(), 1))
  assert.equal(upstream.mock.calls[0]!.arguments[0], "/api/realtime")
})

test("a listener that re-renders still hears the newest version of itself", async (t) => {
  reset(t)
  const first = mock.fn()
  const second = mock.fn()
  const view = render(
    <ConnectedRealtimeProvider enabled connect={connect}>
      <Probe onChange={first} />
    </ConnectedRealtimeProvider>
  )
  await waitFor(() => assert.equal(listening, 1))
  view.rerender(
    <ConnectedRealtimeProvider enabled connect={connect}>
      <Probe onChange={second} />
    </ConnectedRealtimeProvider>
  )
  assert.equal(listening, 1)
  act(() => announce())
  assert.equal(first.mock.callCount(), 0)
  assert.equal(second.mock.callCount(), 1)
})

test("a listener that has unmounted hears nothing", async (t) => {
  reset(t)
  const heard = mock.fn()
  const view = render(
    <ConnectedRealtimeProvider enabled connect={connect}>
      <Probe onChange={heard} />
    </ConnectedRealtimeProvider>
  )
  view.rerender(
    <ConnectedRealtimeProvider enabled connect={connect}>
      {null}
    </ConnectedRealtimeProvider>
  )
  act(() => announce())
  assert.equal(heard.mock.callCount(), 0)
  assert.equal(refresh.mock.callCount(), 1)
})

test("a disabled provider never connects and listeners outside one do nothing", (t) => {
  reset(t)
  const heard = mock.fn()
  render(
    <RealtimeProvider>
      <Probe onChange={heard} />
    </RealtimeProvider>
  )
  render(<Probe onChange={heard} />)
  assert.equal(listening, 0)
  assert.equal(heard.mock.callCount(), 0)
})

test("a tab that becomes visible again catches up, a hidden one does not", async (t) => {
  reset(t)
  const heard = mock.fn()
  render(
    <ConnectedRealtimeProvider enabled connect={connect}>
      <Probe onChange={heard} />
    </ConnectedRealtimeProvider>
  )
  for (const [state, calls] of [
    ["hidden", 0],
    ["visible", 1],
  ] as const) {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => state,
    })
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"))
    })
    assert.equal(heard.mock.callCount(), calls)
  }
})

function service(t: TestContext, reply: () => Response | Promise<Response>) {
  return t.mock.method(globalThis, "fetch", async () => reply())
}

function openDashboard(items: WaitlistEntry[]) {
  render(
    <SignOutProvider>
      <ReauthenticationProvider>
        <ConnectedRealtimeProvider enabled connect={connect}>
          <WaitlistDashboard
            initial={{
              page: list(items),
              error: null,
              asOf: Date.parse("2026-12-06T00:00:00Z"),
            }}
            metrics={undefined}
            permissions={permissions}
          />
        </ConnectedRealtimeProvider>
      </ReauthenticationProvider>
    </SignOutProvider>
  )
}

test("an admission refreshes server totals and reconciles the local count", async (t) => {
  reset(t)
  const admitted = { ...entry, status: "joined_group", revision: 2 } as const
  service(t, () => Response.json(admitted))
  const first = { ...list([entry]), next_cursor: "second-page" }
  const renderPage = (page: WaitlistPage | null, value: number) => (
    <SignOutProvider>
      <ConnectedRealtimeProvider enabled connect={connect}>
        <WaitlistDashboard
          initial={{ page, error: null, asOf: 1796500000000 }}
          permissions={permissions}
          metrics={{
            daily_joins: { value: 0, change_pct: null },
            total: { value: 25, change_pct: null },
            joined_group: { value, change_pct: null },
            trend: [],
          }}
        />
      </ConnectedRealtimeProvider>
    </SignOutProvider>
  )
  const { rerender } = render(renderPage(first, 7))
  fireEvent.click(screen.getByRole("button", { name: "View Adebayo Ajayi" }))
  fireEvent.click(await screen.findByRole("button", { name: "Mark as joined" }))
  const phone = screen.getByRole("textbox", { name: "Full WhatsApp number" })
  fireEvent.change(phone, { target: { value: entry.whatsapp_number } })
  fireEvent.submit(phone.closest("form")!)
  await waitFor(() => assert.equal(refresh.mock.callCount(), 1))
  assert.ok(screen.getByText("8"))
  rerender(renderPage({ ...first, items: [admitted] }, 8))
  assert.ok(screen.getByText("8"))
  assert.equal(screen.queryByText("9"), null)
  rerender(renderPage(null, 8))
  assert.ok(screen.getByText("8"))
})

test("a realtime change refetches the waitlist in place and keeps the search", async (t) => {
  reset(t)
  const upstream = service(t, () => Response.json(list([entry, newcomer])))
  openDashboard([entry])
  await waitFor(() => assert.equal(listening, 1))
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "ada" } })

  act(() => announce())

  await waitFor(() => assert.equal(upstream.mock.callCount(), 1))
  const request = JSON.parse(String(upstream.mock.calls[0]!.arguments[1]!.body))
  assert.deepEqual(request, { action: "list" })
  assert.equal((screen.getByRole("searchbox") as HTMLInputElement).value, "ada")
  assert.equal(screen.queryByRole("alert"), null)
})

test("a refresh that fails quietly does not raise an alert", async (t) => {
  reset(t)
  const upstream = service(t, () =>
    Response.json({ error: "unavailable" }, { status: 503 })
  )
  openDashboard([entry])
  await waitFor(() => assert.equal(listening, 1))

  act(() => announce())

  await waitFor(() => assert.equal(upstream.mock.callCount(), 1))
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(screen.queryByRole("alert"), null)
  assert.ok(screen.getByText("Adebayo Ajayi"))
})

test("a refresh that finds the verification expired asks for it", async (t) => {
  reset(t)
  const upstream = service(t, () =>
    Response.json({ error: "reauthentication_required" }, { status: 403 })
  )
  openDashboard([entry])
  await waitFor(() => assert.equal(listening, 1))

  act(() => announce())

  await waitFor(() => assert.equal(upstream.mock.callCount(), 1))
  await waitFor(() =>
    assert.ok(screen.getByRole("dialog", { name: "Verify your identity" }))
  )
})
