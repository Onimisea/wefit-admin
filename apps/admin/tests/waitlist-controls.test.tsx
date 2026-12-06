import assert from "node:assert/strict"
import { mock, test, type TestContext } from "node:test"

import { JSDOM } from "jsdom"

import type {
  WaitlistEntry,
  WaitlistPage,
  WaitlistRequest,
} from "../lib/waitlist-contract"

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

const { act, cleanup, fireEvent, render, screen, waitFor, within } =
  await import("@testing-library/react")
const { WaitlistDashboard } =
  await import("../components/waitlists/waitlist-dashboard")
const { WaitlistActionDialog } =
  await import("../components/waitlists/waitlist-action-dialog")
const { sendWaitlistRequest, waitlistIssue, waitlistMessage } =
  await import("../components/waitlists/waitlist-client")
const { waitlistPage } = await import("../lib/waitlist-contract")
const { SheetContent, sheetMotion } =
  await import("@workspace/ui/components/sheet")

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
const joined: WaitlistEntry = {
  ...entry,
  id: "019a0313-2953-7000-8000-000000000002",
  full_name: "Ada Nwosu",
  email: "ada@example.com",
  whatsapp_number: "+2348012347364",
  status: "joined_group",
  group_joined_at: entry.created_at + 3600,
}
const permissions = { admit: true, manage: true, delete: true }
const reader = { admit: false, manage: false, delete: false }
const metrics = {
  daily_joins: { value: 34, change_pct: 8 },
  total: { value: 1284, change_pct: null },
  joined_group: { value: 946, change_pct: null },
  trend: [],
}

function list(
  items: WaitlistEntry[],
  next_cursor: string | null = null
): WaitlistPage {
  return { items, next_cursor }
}

function service(
  t: TestContext,
  reply: (input: WaitlistRequest) => Response | Promise<Response>
) {
  return t.mock.method(
    globalThis,
    "fetch",
    async (url: RequestInfo | URL, options?: RequestInit) => {
      assert.equal(url, "/api/waitlists")
      assert.equal(options?.method, "POST")
      assert.equal(options?.cache, "no-store")
      assert.equal(
        new Headers(options?.headers).get("content-type"),
        "application/json"
      )
      return reply(JSON.parse(String(options?.body)))
    }
  )
}

function pendingResponse() {
  let resolve!: (response: Response) => void
  const promise = new Promise<Response>((complete) => {
    resolve = complete
  })
  return { promise, resolve }
}

function dashboard(
  t: TestContext,
  {
    page = list([entry, joined], "next-page"),
    error = null,
    viewer = permissions,
    stats = metrics,
  }: {
    page?: WaitlistPage | null
    error?: string | null
    viewer?: { admit: boolean | null; manage: boolean; delete: boolean }
    stats?: typeof metrics | null
  } = {}
) {
  t.after(cleanup)
  render(
    <WaitlistDashboard
      initial={{ page, error, asOf: Date.parse("2026-12-06T00:00:00Z") }}
      metrics={stats ?? undefined}
      permissions={viewer}
    />
  )
}

function press(name: string, root = screen) {
  fireEvent.click(root.getByRole("button", { name }))
}

function field(name: string, value: string) {
  fireEvent.change(screen.getByLabelText(name, { exact: true }), {
    target: { value },
  })
}

function submitFrom(label: string) {
  const form = screen.getByLabelText(label, { exact: true }).closest("form")
  assert.ok(form)
  fireEvent.submit(form)
}

function search(value: string) {
  const input = screen.getByRole("searchbox")
  fireEvent.change(input, { target: { value } })
  submitFrom("Exact email or WhatsApp number on this page")
}

function nextFrame() {
  return new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
}

function panel() {
  return within(screen.getByRole("dialog", { name: "Waitlist entry" }))
}

async function openEntry(name = "Adebayo Ajayi") {
  press(`View ${name}`)
  return screen.findByRole("dialog", { name: "Waitlist entry" })
}

async function closeEntry() {
  press("Close waitlist entry")
  await waitFor(() =>
    assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  )
}

test("clearing the exact search also clears its live result announcement", async (t) => {
  dashboard(t)
  search(" Adebayo@example.com ")
  await screen.findByRole("dialog", { name: "Waitlist entry" })
  await closeEntry()
  assert.ok(screen.getByText("One matching entry on this page."))
  assert.ok(screen.getByText("1 exact match on this page"))
  const input = screen.getByRole("searchbox")
  fireEvent.change(input, { target: { value: "" } })
  assert.ok(!screen.queryByText("One matching entry on this page."))
  assert.ok(screen.getByRole("button", { name: "View Ada Nwosu" }))
})

test("exact misses, whitespace searches, pointer and keyboard selection, and close", async (t) => {
  dashboard(t)
  search("unknown@example.com")
  assert.ok(screen.getByText("No exact match on this page."))
  assert.ok(screen.getByText("0 exact matches on this page"))
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))

  search("  ")
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  const candidate = screen.getByRole("button", { name: "View Ada Nwosu" })
  await act(async () => {
    fireEvent.click(candidate.closest("tr")!)
    await nextFrame()
  })
  assert.ok(panel().getByText("Ada Nwosu"))
  assert.ok(panel().getByText("5 Dec 2026, 15:27 WAT"))
  assert.ok(!panel().queryByRole("button", { name: "Mark as joined" }))
  await waitFor(() =>
    assert.equal(
      document.activeElement?.getAttribute("aria-label"),
      "Close waitlist entry"
    )
  )

  await closeEntry()
  assert.equal(candidate.getAttribute("aria-expanded"), "false")
  const first = screen.getByRole("button", { name: "View Adebayo Ajayi" })
  await act(async () => {
    first.focus()
    fireEvent.keyDown(first, { key: "Enter", code: "Enter" })
    fireEvent.keyUp(first, { key: "Enter", code: "Enter" })
    await nextFrame()
  })
  assert.ok(panel().getByText("+2348012340182"))
  assert.equal(first.getAttribute("aria-controls"), "waitlist-entry")
})

test("status filters use Core cursors and return to the first page", async (t) => {
  const requests: WaitlistRequest[] = []
  service(t, (input) => {
    requests.push(input)
    assert.equal(input.action, "list")
    if (input.status === "confirmed") return Response.json(list([]))
    if (input.cursor) return Response.json(list([joined]))
    return Response.json(list([joined], "joined-page"))
  })
  dashboard(t)
  assert.ok(screen.getByText("Showing 1–2 of 1,284 entries"))
  press("Joined group")
  await screen.findByText("Showing 1–1 of 946 entries")
  press("Next")
  await screen.findByText("Page 2")
  assert.ok(screen.getByText("Showing 2–2 of 2 entries"))
  press("Previous")
  await screen.findByText("Page 1")
  press("Awaiting group")
  await screen.findByText("No matching entries")
  assert.deepEqual(requests, [
    { action: "list", status: "joined_group" },
    { action: "list", status: "joined_group", cursor: "joined-page" },
    { action: "list", status: "joined_group" },
    { action: "list", status: "confirmed" },
  ])
})

test("expired cursors recover to page one and retryable failures keep the visible page", async (t) => {
  let requests = 0
  service(t, (input) => {
    assert.equal(input.action, "list")
    requests++
    if (input.cursor)
      return Response.json({ error: "invalid_request" }, { status: 422 })
    if (requests === 2) throw Error("network unavailable")
    return Response.json(list([entry]))
  })
  dashboard(t)
  press("Next")
  await screen.findByText("This page link expired. Start again from page 1.")
  assert.ok(screen.getByRole("button", { name: "View Adebayo Ajayi" }))
  press("Go to page 1")
  await screen.findByRole("button", { name: "Retry" })
  press("Retry")
  await screen.findByText("Showing 1–1 of 1 entries")
  assert.equal(requests, 3)
})

for (const code of [
  "forbidden",
  "session_expired",
  "reauthentication_required",
]) {
  test(`a ${code} refusal hides protected rows and actions`, async (t) => {
    service(t, () => Response.json({ error: code }, { status: 403 }))
    dashboard(t)
    press("Joined group")
    await screen.findByRole("alert")
    assert.ok(!screen.queryByRole("table"))
    assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
    assert.equal(
      screen.queryByRole("link", { name: "Sign in" })?.getAttribute("href"),
      code === "forbidden" ? undefined : "/signin"
    )
  })
}

test("a locked list shows the error and empty metrics", (t) => {
  dashboard(t, {
    page: null,
    error: "session_expired",
    viewer: reader,
    stats: null,
  })
  assert.equal(
    screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
    "/signin"
  )
  assert.equal(screen.getAllByLabelText("Unavailable").length, 3)
  assert.ok(!screen.queryByRole("table"))
})

test("an empty list has its own status and read-only rows show no mutations", async (t) => {
  service(t, () => Response.json(list([{ ...joined, group_joined_at: null }])))
  dashboard(t, { page: list([]), stats: null, viewer: reader })
  assert.ok(screen.getByText("No entries"))
  press("Joined group")
  await screen.findByRole("button", { name: "View Ada Nwosu" })
  await openEntry("Ada Nwosu")
  assert.equal(panel().queryAllByRole("button").length, 1)
  assert.ok(!panel().queryByText("5 Dec 2026, 15:27 WAT"))
})

test("edit saves changed fields with the current revision and keeps the selection", async (t) => {
  service(t, (input) => {
    assert.deepEqual(input, {
      action: "patch",
      id: entry.id,
      revision: 1,
      change: { wellness_goal: "Walk daily" },
    })
    return Response.json({ ...entry, revision: 2, wellness_goal: "Walk daily" })
  })
  dashboard(t)
  await openEntry()
  press("Edit details")
  field("Wellness goal", " Walk daily ")
  submitFrom("Wellness goal")
  await screen.findByText("Entry details saved.")
  assert.ok(panel().getByText("Walk daily"))
})

test("admission requires the matching number and removes the entry from the pending filter", async (t) => {
  let admitted = false
  const api = service(t, (input) => {
    if (input.action === "list")
      return Response.json(
        list(admitted ? [] : [entry, { ...joined, status: "confirmed" }])
      )
    assert.deepEqual(input, {
      action: "patch",
      id: entry.id,
      revision: 1,
      change: { status: "joined_group" },
    })
    admitted = true
    return Response.json({ ...entry, status: "joined_group", revision: 2 })
  })
  dashboard(t, {
    page: list([entry, { ...joined, status: "confirmed" }]),
    stats: null,
  })
  press("Awaiting group")
  await screen.findByText("Showing 1–2 of 2 entries")
  await openEntry()
  press("Mark as joined")
  field("Full WhatsApp number", "+2348012340000")
  submitFrom("Full WhatsApp number")
  await screen.findByText("The WhatsApp number doesn’t match this entry.")
  assert.equal(api.mock.callCount(), 1)
  field("Full WhatsApp number", " +234 801-234-0182 ")
  submitFrom("Full WhatsApp number")
  await screen.findByText("Entry marked as joined.")
  await screen.findByText("No matching entries")
  const metric = within(screen.getByRole("group", { name: "Waitlist metrics" }))
    .getByText("Joined group")
    .closest('[data-slot="card"]')
  assert.ok(metric)
  assert.ok(within(metric as HTMLElement).getByText("1"))
})

test("revision conflicts reload the selected entry and ask the operator to review", async (t) => {
  service(t, (input) =>
    input.action === "list"
      ? Response.json(
          list([{ ...entry, full_name: "Adebayo Updated", revision: 2 }])
        )
      : Response.json({ error: "revision_conflict" }, { status: 412 })
  )
  dashboard(t)
  await openEntry()
  press("Edit details")
  field("Full name", "Adebayo Local")
  submitFrom("Full name")
  await screen.findByText(
    "This entry changed. Review the refreshed details before trying again."
  )
  await within(
    screen.getByRole("dialog", { name: "Waitlist entry" })
  ).findByText("Adebayo Updated")
})

const flow_id = "F".repeat(43)
const challenge = {
  step: "assert_passkey",
  flow_id,
  public_key: { challenge: "abc" },
}
const assertion = {
  type: "public-key",
  id: "abc",
  rawId: "abc",
  clientExtensionResults: {},
  response: {
    clientDataJSON: "abc",
    authenticatorData: "abc",
    signature: "abc",
  },
}

function actionDialog(t: TestContext, action: "edit" | "admit" | "delete") {
  t.after(cleanup)
  const close = t.mock.fn<() => void>()
  const onUpdated = t.mock.fn<(updated: WaitlistEntry | null) => void>()
  const onStale = t.mock.fn<(code: string) => void>()
  render(
    <WaitlistActionDialog
      action={action}
      entry={entry}
      close={close}
      onUpdated={onUpdated}
      onStale={onStale}
    />
  )
  return { close, onUpdated, onStale }
}

test("editing an unchanged entry returns without a write and allows escape or cancellation", async (t) => {
  const api = service(t, () => {
    throw Error("unexpected write")
  })
  const { close } = actionDialog(t, "edit")
  submitFrom("Full name")
  await waitFor(() => assert.equal(close.mock.callCount(), 1))
  assert.equal(api.mock.callCount(), 0)
  press("Cancel")
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })
  assert.equal(close.mock.callCount(), 3)
})

test("the delete workflow uses password then authenticator before updating the table", async (t) => {
  service(t, (input) => {
    if (input.action === "list") return Response.json(list([joined]))
    if (input.action === "start_delete") {
      assert.equal(input.method, "password_totp")
      return Response.json({ step: "password", flow_id })
    }
    assert.equal(input.action, "confirm_delete")
    if (input.answer.step === "password") {
      assert.deepEqual(input.answer, {
        step: "password",
        password: "local-password",
        flow_id,
      })
      return Response.json({ step: "totp", flow_id })
    }
    assert.deepEqual(input.answer, { step: "totp", code: "123456", flow_id })
    return Response.json({ deleted: true })
  })
  dashboard(t)
  await openEntry()
  press("Delete entry")
  press("Use password + authenticator")
  await screen.findByLabelText("Password")
  field("Password", "local-password")
  submitFrom("Password")
  await screen.findByLabelText("Authenticator code")
  field("Authenticator code", "123456")
  submitFrom("Authenticator code")
  await screen.findByText("Waitlist entry deleted.")
  await waitFor(() =>
    assert.ok(!screen.queryByRole("button", { name: "View Adebayo Ajayi" }))
  )
})

test("passkey deletion posts the assertion and handles a cancelled prompt", async (t) => {
  class Credential {
    static parseRequestOptionsFromJSON(options: object) {
      return options
    }
    toJSON() {
      return assertion
    }
  }
  const previous = Object.getOwnPropertyDescriptor(
    globalThis,
    "PublicKeyCredential"
  )
  Object.defineProperty(globalThis, "PublicKeyCredential", {
    configurable: true,
    value: Credential,
  })
  t.after(() => {
    if (previous)
      Object.defineProperty(globalThis, "PublicKeyCredential", previous)
    else Reflect.deleteProperty(globalThis, "PublicKeyCredential")
  })
  let cancelled = true
  Object.defineProperty(navigator, "credentials", {
    configurable: true,
    value: {
      get: async () => {
        if (cancelled) throw new DOMException("Cancel", "NotAllowedError")
        return new Credential()
      },
    },
  })
  t.after(() => Reflect.deleteProperty(navigator, "credentials"))
  const api = service(t, (input) => {
    if (input.action === "start_delete") return Response.json(challenge)
    assert.deepEqual(input, {
      action: "confirm_delete",
      id: entry.id,
      revision: 1,
      answer: { step: "passkey", flow_id, credential: assertion },
    })
    return Response.json({ deleted: true })
  })
  const { onUpdated } = actionDialog(t, "delete")
  press("Verify with passkey")
  await screen.findByText(/cancelled or timed out/)
  assert.equal(api.mock.callCount(), 1)
  cancelled = false
  press("Verify with passkey")
  await waitFor(() =>
    assert.deepEqual(onUpdated.mock.calls[0]?.arguments, [null])
  )
})

test("busy submissions stay protected from duplicate submits and dismissal, then surface reauthentication", async (t) => {
  const reply = pendingResponse()
  const api = service(t, () => reply.promise)
  const { close } = actionDialog(t, "edit")
  field("Wellness goal", "Walk daily")
  submitFrom("Wellness goal")
  assert.ok(
    screen
      .getByRole("button", { name: "Please wait…" })
      .hasAttribute("disabled")
  )
  submitFrom("Wellness goal")
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })
  assert.equal(api.mock.callCount(), 1)
  assert.equal(close.mock.callCount(), 0)
  await act(() =>
    reply.resolve(
      Response.json({ error: "reauthentication_required" }, { status: 403 })
    )
  )
  assert.equal(
    screen.getByRole("link", { name: "Sign in" }).getAttribute("href"),
    "/signin"
  )
})

test("a missing entry dismisses the action through the stale-entry path", async (t) => {
  service(t, () => Response.json({ error: "not_found" }, { status: 404 }))
  const { onStale } = actionDialog(t, "edit")
  field("Full name", "Adebayo Bello")
  submitFrom("Full name")
  await waitFor(() =>
    assert.deepEqual(onStale.mock.calls[0]?.arguments, ["not_found"])
  )
})

test("the request client distinguishes recognized errors and unparseable responses", async (t) => {
  let reply = Response.json({ error: "forbidden" }, { status: 403 })
  service(t, () => reply.clone())
  await assert.rejects(
    sendWaitlistRequest({ action: "list" }, waitlistPage),
    (error) => waitlistIssue(error) === "forbidden"
  )
  for (const body of [null, "unexpected", {}, { error: 403 }]) {
    reply = Response.json(body, { status: 500 })
    await assert.rejects(
      sendWaitlistRequest({ action: "list" }, waitlistPage),
      (error) => waitlistIssue(error) === "unavailable"
    )
  }
  reply = new Response("non-JSON", { status: 502 })
  await assert.rejects(
    sendWaitlistRequest({ action: "list" }, waitlistPage),
    (error) => waitlistIssue(error) === "unavailable"
  )
  assert.equal(waitlistMessage("unknown"), waitlistMessage("unavailable"))
})

test("pagination accepts only one request while the status and cursor change are pending", async (t) => {
  const result = pendingResponse()
  const api = service(t, () => result.promise)
  dashboard(t)
  const next = screen.getByRole("button", { name: "Next" })
  act(() => {
    next.click()
    next.click()
  })
  assert.equal(api.mock.callCount(), 1)
  assert.ok(next.hasAttribute("disabled"))
  assert.ok(
    screen.getByRole("button", { name: "Find" }).hasAttribute("disabled")
  )
  assert.ok(
    screen
      .getByRole("button", { name: "Awaiting group" })
      .hasAttribute("disabled")
  )
  assert.equal(
    screen
      .getByRole("group", { name: "Waitlist entries" })
      .getAttribute("aria-busy"),
    "true"
  )
  await act(() => result.resolve(Response.json(list([entry]))))
  assert.ok(screen.getByText("Page 2"))
  assert.ok(next.hasAttribute("disabled"))
  next.click()
  assert.equal(api.mock.callCount(), 1)
})

test("a delete cannot be submitted before choosing a verification method", async (t) => {
  const api = service(t, () => {
    throw Error("unexpected write")
  })
  actionDialog(t, "delete")
  const form = screen
    .getByRole("dialog", { name: "Delete entry" })
    .querySelector("form")
  assert.ok(form)
  await act(async () => {
    fireEvent.submit(form)
  })
  assert.equal(api.mock.callCount(), 0)
})

test("cancelling an action in the dashboard keeps the entry selected without a write", async (t) => {
  const api = service(t, () => {
    throw Error("unexpected write")
  })
  dashboard(t)
  await openEntry()
  press("Edit details")
  assert.ok(screen.getByRole("dialog", { name: "Edit details" }))
  press("Cancel")
  assert.ok(!screen.queryByRole("dialog", { name: "Edit details" }))
  assert.ok(panel().getByText("Adebayo Ajayi"))
  assert.equal(api.mock.callCount(), 0)
})

test("cursor pagination leaves the total unstated when Core has no count for the active filter", async (t) => {
  service(t, () => Response.json(list([entry], "another-page")))
  dashboard(t)
  press("Awaiting group")
  await screen.findByText("Showing 1–1 entries")
  assert.ok(
    !screen.getByRole("button", { name: "Next" }).hasAttribute("disabled")
  )
})

test("an entry opens in a separate sheet with its full number and record details", async (t) => {
  dashboard(t, {
    page: list([
      {
        ...entry,
        email_verified_at: entry.created_at - 180,
        updated_at: entry.created_at + 300,
      },
    ]),
  })
  const table = screen.getByRole("table", { name: "Waitlist entries" })
  assert.ok(within(table).getByText(entry.whatsapp_number))
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  press("View Adebayo Ajayi")
  const sheet = await screen.findByRole("dialog", { name: "Waitlist entry" })
  assert.ok(sheet.closest('[data-slot="sheet-overlay"]'))
  assert.ok(!table.contains(sheet))
  for (const detail of [
    entry.whatsapp_number,
    entry.id,
    "Email verified",
    "Last updated",
    "5 Dec 2026, 14:24 WAT",
    "5 Dec 2026, 14:32 WAT",
  ]) {
    assert.ok(within(sheet).getByText(detail))
  }
})

test("the sheet omits its overlay when closed and enters from the right when motion is enabled", (t) => {
  t.after(cleanup)
  render(<SheetContent animation="closed">Details</SheetContent>)
  assert.ok(!screen.queryByText("Details"))
  const transition = sheetMotion(false)
  assert.equal(transition.panel.closed.x, "100%")
  assert.equal(transition.panel.open.x, 0)
  assert.ok(transition.panel.open.transition.duration > 0)
})

for (const canAdmit of [true, false]) {
  test(`the drawer uses Core’s current admission permission: ${canAdmit}`, async (t) => {
    dashboard(t, {
      viewer: { ...reader, admit: !canAdmit },
      page: { ...list([entry]), can_admit: canAdmit },
    })
    await openEntry()
    assert.equal(
      Boolean(panel().queryByRole("button", { name: "Mark as joined" })),
      canAdmit
    )
  })
}

test("a pending entry offers admission when older Core omits capabilities and Core rejects an unauthorized attempt", async (t) => {
  const api = service(t, (input) => {
    assert.equal(input.action, "patch")
    return Response.json({ error: "forbidden" }, { status: 403 })
  })
  dashboard(t, { viewer: { ...reader, admit: null } })
  await openEntry()
  press("Mark as joined")
  assert.equal(api.mock.callCount(), 0)
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
  await screen.findByText("You don’t have access to this waitlist operation.")
  assert.equal(api.mock.callCount(), 1)
})

test("a complete waitlist produces real counts when Overview is unavailable", async (t) => {
  const beforeMidnight = {
    ...entry,
    created_at: Date.parse("2026-12-05T22:59:59Z") / 1000,
  }
  const afterMidnight = {
    ...joined,
    created_at: Date.parse("2026-12-05T23:00:00Z") / 1000,
  }
  service(t, () => Response.json(list([afterMidnight])))
  dashboard(t, { stats: null, page: list([afterMidnight, beforeMidnight]) })
  const cards = screen.getByRole("group", { name: "Waitlist metrics" })
  function expectCard(label: string, value: string) {
    const card = within(cards).getByText(label).closest('[data-slot="card"]')
    assert.ok(card)
    assert.ok(within(card as HTMLElement).getByText(value))
  }
  expectCard("Retained joins today", "1")
  expectCard("Total waitlist", "2")
  expectCard("Joined group", "1")
  press("Joined group")
  await screen.findByText("Showing 1–1 of 1 entries")
  expectCard("Total waitlist", "2")
})

test("search uses the same enclosing pill, input and submit styles as Sign In", (t) => {
  dashboard(t)
  const input = screen.getByRole("searchbox")
  const find = screen.getByRole("button", { name: "Find" })
  const container = input.closest('[data-slot="field-content"]')
  assert.ok(container)
  assert.ok(container.contains(find))
  assert.ok(
    container.classList.contains("has-[:placeholder-shown]:border-wefit-lime")
  )
  assert.ok(input.classList.contains("placeholder:text-wefit-text-secondary"))
  assert.ok(find.classList.contains("[box-shadow:none]!"))
})

test("an incomplete list does not pretend to supply dashboard totals", (t) => {
  dashboard(t, { page: list([entry, joined], "more"), stats: null })
  const cards = screen.getByRole("group", { name: "Waitlist metrics" })
  assert.equal(within(cards).getAllByLabelText("Unavailable").length, 3)
  assert.ok(!within(cards).queryByText("Retained joins today"))
})
