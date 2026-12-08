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
const { WaitlistAdmissionDialog } =
  await import("../components/waitlists/waitlist-admission-dialog")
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
      canDelete={viewer.delete}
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
  submitFrom(
    "Search by name, WhatsApp number, wellness goal, or status on this page"
  )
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

test("clearing the search also clears its live result announcement", async (t) => {
  dashboard(t)
  search(" BAyo Aj ")
  await screen.findByRole("dialog", { name: "Waitlist entry" })
  await closeEntry()
  assert.ok(screen.getByText("One matching entry on this page."))
  assert.ok(screen.getByText("1 match on this page"))
  const input = screen.getByRole("searchbox")
  fireEvent.change(input, { target: { value: "" } })
  assert.ok(!screen.queryByText("One matching entry on this page."))
  assert.ok(screen.getByRole("button", { name: "View Ada Nwosu" }))
})

test("partial status searches keep all matches visible without opening the drawer", (t) => {
  const backend = service(t, () => Response.json(list([])))
  dashboard(t)
  search("GrOup")
  assert.ok(screen.getByText("2 matches on this page"))
  assert.ok(screen.getByRole("button", { name: "View Adebayo Ajayi" }))
  assert.ok(screen.getByRole("button", { name: "View Ada Nwosu" }))
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  assert.equal(backend.mock.callCount(), 0)
})

test("search misses, whitespace searches, pointer and keyboard selection, and close", async (t) => {
  dashboard(t)
  search("unknown@example.com")
  assert.ok(screen.getByText("No matches on this page."))
  assert.ok(screen.getByText("0 matches on this page"))
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))

  search("  ")
  assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  const candidate = screen.getByRole("button", { name: "View Ada Nwosu" })
  await act(async () => {
    fireEvent.click(candidate.closest("tr")!)
    await nextFrame()
  })
  assert.ok(panel().getByText("Ada Nwosu"))
  assert.ok(panel().getByText("5th, Saturday, 2026, 3:27 pm WAT"))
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
      code === "session_expired" ? "/signin" : undefined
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
  assert.ok(!panel().queryByText("5th, Saturday, 2026, 3:27 pm WAT"))
})

test("admission updates the selected entry without fetching the unfiltered list again", async (t) => {
  const api = service(t, (input) => {
    assert.equal(input.action, "patch")
    return Response.json({ ...entry, revision: 2, status: "joined_group" })
  })
  dashboard(t)
  await openEntry()
  press("Mark as joined")
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
  await screen.findByText("Entry marked as joined.")
  assert.ok(panel().getByText("Adebayo Ajayi"))
  assert.ok(panel().getAllByText("Joined group", { exact: true }).length > 0)
  assert.ok(!panel().queryByRole("button", { name: "Mark as joined" }))
  assert.equal(api.mock.callCount(), 1)
})

test("successful admission immediately increments the joined total on a paginated list", async (t) => {
  const backend = service(t, () =>
    Response.json({ ...entry, revision: 2, status: "joined_group" })
  )
  dashboard(t)
  await openEntry()
  press("Mark as joined")
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
  await screen.findByText("Entry marked as joined.")
  await closeEntry()
  const cards = within(screen.getByRole("group", { name: "Waitlist metrics" }))
  assert.ok(cards.getByText("947"))
  assert.equal(backend.mock.callCount(), 1)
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

for (const [error, status, message] of [
  [
    "revision_conflict",
    412,
    "This entry changed. Review the refreshed details before trying again.",
  ],
  ["revision_required", 428, "Review the refreshed entry before trying again."],
] as const) {
  test(`${error} reloads the selected entry and asks the operator to review`, async (t) => {
    service(t, (input) =>
      input.action === "list"
        ? Response.json(
            list([{ ...entry, full_name: "Adebayo Updated", revision: 2 }])
          )
        : Response.json({ error }, { status })
    )
    dashboard(t)
    await openEntry()
    press("Mark as joined")
    field("Full WhatsApp number", entry.whatsapp_number)
    submitFrom("Full WhatsApp number")
    await screen.findByText(message)
    await within(
      screen.getByRole("dialog", { name: "Waitlist entry" })
    ).findByText("Adebayo Updated")
  })
}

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

function admissionDialog(t: TestContext) {
  t.after(cleanup)
  const close = t.mock.fn<() => void>()
  const onAdmitted = t.mock.fn<(updated: WaitlistEntry) => void>()
  const onStale = t.mock.fn<(code: string) => void>()
  render(
    <WaitlistAdmissionDialog
      entry={entry}
      close={close}
      onAdmitted={onAdmitted}
      onStale={onStale}
    />
  )
  return { close, onAdmitted, onStale }
}

test("the admission modal uses the shared pill field and label styling", (t) => {
  admissionDialog(t)
  const input = screen.getByRole<HTMLInputElement>("textbox", {
    name: "Full WhatsApp number",
  })
  const container = input.closest('[data-slot="field-content"]')
  assert.ok(container)
  assert.ok(
    container.classList.contains("has-[:placeholder-shown]:border-wefit-lime")
  )
  assert.ok(container.classList.contains("border-wefit-coral"))
  assert.ok(input.classList.contains("rounded-full"))
  assert.ok(input.classList.contains("placeholder:text-wefit-text-secondary"))
  assert.ok(input.labels?.[0]?.classList.contains("font-bold"))
  assert.equal(input.type, "tel")
  assert.equal(input.name, "phone")
  assert.equal(input.required, true)
})

test("busy submissions stay protected from duplicate submits and dismissal, then surface reauthentication", async (t) => {
  const reply = pendingResponse()
  const api = service(t, () => reply.promise)
  const { close, onStale } = admissionDialog(t)
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
  assert.ok(
    screen
      .getByRole("button", { name: "Please wait…" })
      .hasAttribute("disabled")
  )
  submitFrom("Full WhatsApp number")
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" })
  assert.equal(api.mock.callCount(), 1)
  assert.equal(close.mock.callCount(), 0)
  await act(() =>
    reply.resolve(
      Response.json({ error: "reauthentication_required" }, { status: 403 })
    )
  )
  assert.equal(onStale.mock.calls[0]?.arguments[0], "reauthentication_required")
})

test("a missing entry dismisses the action through the stale-entry path", async (t) => {
  service(t, () => Response.json({ error: "not_found" }, { status: 404 }))
  const { onStale } = admissionDialog(t)
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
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

test("cancelling an action in the dashboard keeps the entry selected without a write", async (t) => {
  const api = service(t, () => {
    throw Error("unexpected write")
  })
  dashboard(t)
  await openEntry()
  press("Mark as joined")
  assert.ok(screen.getByRole("dialog", { name: "Mark as joined" }))
  press("Cancel")
  assert.ok(!screen.queryByRole("dialog", { name: "Mark as joined" }))
  press("Mark as joined")
  fireEvent.keyDown(screen.getByRole("dialog", { name: "Mark as joined" }), {
    key: "Escape",
  })
  assert.ok(!screen.queryByRole("dialog", { name: "Mark as joined" }))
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
  const overlay = sheet.closest('[data-slot="sheet-overlay"]')
  assert.ok(overlay?.classList.contains("bg-transparent"))
  assert.ok(sheet.classList.contains("font-sans"))
  for (const name of ["Waitlist entry", "History"]) {
    assert.ok(
      within(sheet)
        .getByRole("heading", { name })
        .classList.contains("font-heading")
    )
  }
  assert.ok(within(sheet).getByRole("button", { name: "Mark as joined" }))
  assert.ok(
    within(sheet)
      .getByRole("button", { name: "Delete" })
      .classList.contains("no-underline")
  )
  assert.ok(!within(sheet).queryByRole("button", { name: "Edit details" }))
  assert.ok(!table.contains(sheet))
  for (const detail of [
    entry.whatsapp_number,
    entry.id,
    "Email verified",
    "Last updated",
    "5th, Saturday, 2026, 2:24 pm WAT",
    "5th, Saturday, 2026, 2:32 pm WAT",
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
    assert.equal(panel().queryByRole("button", { name: "Delete" }), null)
  })
}

test("a super admin verifies a deletion with password and TOTP before the row is removed", async (t) => {
  const passwordReply = pendingResponse()
  const api = service(t, (input) => {
    if (input.action === "start_delete") {
      assert.deepEqual(input, {
        action: "start_delete",
        id: joined.id,
        method: "password_totp",
      })
      return Response.json({ step: "password", flow_id })
    }
    assert.equal(input.action, "confirm_delete")
    assert.equal(input.id, joined.id)
    assert.equal(input.revision, joined.revision)
    if (input.answer.step === "password") {
      assert.equal(input.answer.password, "fixture-password")
      return passwordReply.promise
    }
    assert.deepEqual(input.answer, { step: "totp", flow_id, code: "123456" })
    return Response.json({ deleted: true })
  })
  dashboard(t, { page: list([entry, joined]), stats: null })
  await openEntry("Ada Nwosu")
  press("Delete")
  assert.equal(api.mock.callCount(), 0)
  const modal = await screen.findByRole("dialog", { name: "Delete" })
  fireEvent.submit(modal.querySelector("form")!)
  assert.equal(api.mock.callCount(), 0)
  press("Use password + authenticator")
  await screen.findByLabelText("Password")
  field("Password", "fixture-password")
  submitFrom("Password")
  submitFrom("Password")
  assert.equal(api.mock.callCount(), 2)
  await act(() =>
    passwordReply.resolve(Response.json({ step: "totp", flow_id }))
  )
  await screen.findByLabelText("Authenticator code")
  field("Authenticator code", "123456")
  submitFrom("Authenticator code")
  await screen.findByText("Waitlist entry deleted.")
  await waitFor(() => assert.equal(screen.queryByRole("dialog"), null))
  assert.equal(screen.queryByText(joined.full_name), null)
  assert.ok(screen.getByText(entry.full_name))
  assert.equal(api.mock.callCount(), 3)
})

test("the Delete dialog can be dismissed before verification and handles an expired session", async (t) => {
  const api = service(t, () =>
    Response.json({ error: "session_expired" }, { status: 401 })
  )
  dashboard(t)
  await openEntry()
  press("Delete")
  const deletion = screen.getByRole("dialog", { name: "Delete" })
  fireEvent.keyDown(deletion, { key: "Escape" })
  await waitFor(() =>
    assert.equal(screen.queryByRole("dialog", { name: "Delete" }), null)
  )
  assert.equal(api.mock.callCount(), 0)
  press("Delete")
  press("Use password + authenticator")
  assert.equal(
    (await screen.findByRole("link", { name: "Sign in" })).getAttribute("href"),
    "/signin"
  )
  press("Cancel")
  assert.equal(screen.queryByRole("dialog", { name: "Delete" }), null)
})

test("Delete handles a cancelled passkey, a stale revision, and a successful passkey retry", async (t) => {
  class Credential {
    static parseRequestOptionsFromJSON(options: object) {
      return options
    }
    toJSON() {
      return assertion
    }
  }
  let cancel = true
  Object.defineProperty(globalThis, "PublicKeyCredential", {
    value: Credential,
    configurable: true,
  })
  Object.defineProperty(navigator, "credentials", {
    value: {
      async get() {
        if (cancel) throw new DOMException("Cancelled", "NotAllowedError")
        return new Credential()
      },
    },
    configurable: true,
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, "PublicKeyCredential")
    Reflect.deleteProperty(navigator, "credentials")
  })
  let stale = true
  service(t, (input) => {
    if (input.action === "list")
      return Response.json(list([{ ...entry, revision: 2 }]))
    if (input.action === "start_delete") {
      assert.equal(input.method, "passkey")
      return Response.json(challenge)
    }
    assert.equal(input.action, "confirm_delete")
    assert.deepEqual(input.answer, {
      step: "passkey",
      flow_id,
      credential: assertion,
    })
    assert.equal(input.revision, stale ? 1 : 2)
    return stale
      ? Response.json({ error: "revision_conflict" }, { status: 412 })
      : Response.json({ deleted: true })
  })
  dashboard(t)
  await openEntry()
  press("Delete")
  press("Verify with passkey")
  await screen.findByText(/Passkey signin was cancelled/)
  cancel = false
  press("Verify with passkey")
  await screen.findByText(/Review the refreshed details/)
  await within(
    screen.getByRole("dialog", { name: "Waitlist entry" })
  ).findByText("2")
  stale = false
  press("Delete")
  press("Verify with passkey")
  await screen.findByText("Waitlist entry deleted.")
  assert.ok(!screen.queryByRole("button", { name: "View Adebayo Ajayi" }))
})

test("a pending entry offers admission when older Core omits capabilities and Core rejects an unauthorized attempt", async (t) => {
  const api = service(t, (input) => {
    assert.equal(input.action, "patch")
    return Response.json({ error: "forbidden" }, { status: 403 })
  })
  dashboard(t, { viewer: { ...reader, admit: null } })
  const find = screen.getByRole("button", { name: "Find" })
  await openEntry()
  const admit = panel().getByRole("button", { name: "Mark as joined" })
  const styleClasses = (button: HTMLElement) =>
    [...button.classList].filter(
      (name) => name !== "w-full" && name !== "md:w-auto"
    )
  assert.deepEqual(styleClasses(admit), styleClasses(find))
  assert.ok(admit.classList.contains("hover:bg-wefit-coral"))
  assert.ok(admit.classList.contains("focus:bg-wefit-coral"))
  assert.ok(admit.classList.contains("duration-240"))
  assert.equal(admit.getAttribute("type"), "button")
  press("Mark as joined")
  const confirmation = screen.getByRole("dialog", { name: "Mark as joined" })
  const confirm = within(confirmation).getByRole("button", {
    name: "Mark as joined",
  })
  assert.deepEqual(styleClasses(confirm), styleClasses(find))
  assert.equal(confirm.getAttribute("type"), "submit")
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
  expectCard("Joined today", "1")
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
  const today = within(cards)
    .getByText("Joined today")
    .closest('[data-slot="card"]')
  assert.ok(today)
  assert.ok(within(today as HTMLElement).getByLabelText("Unavailable"))
})

test("a stale dashboard opens a blocking MFA dialog and keeps background controls inert", async (t) => {
  const { ReauthenticationProvider } =
    await import("../components/auth/reauthentication")
  const { SignOutButton, SignOutProvider } =
    await import("../components/overview/signout-button")
  const { Button } = await import("@workspace/ui/components/button")
  t.after(cleanup)
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ methods: ["passkey", "totp", "password_totp"] })
  )
  render(
    <SignOutProvider>
      <ReauthenticationProvider required>
        <Button>Background action</Button>
        <SignOutButton />
      </ReauthenticationProvider>
    </SignOutProvider>
  )
  const modal = await screen.findByRole("dialog", {
    name: "Verify your identity",
  })
  await within(modal).findByRole("button", { name: "Use passkey" })
  const methods = within(modal).getByRole("group", {
    name: "Verification methods",
  })
  assert.ok(methods.classList.contains("grid"))
  const options = within(methods).getAllByRole("button")
  assert.deepEqual(
    options.map((button) => button.textContent),
    ["Use passkey", "Authenticator app", "Password + Authenticator code"]
  )
  for (const option of options) {
    assert.ok(option.querySelector('svg[aria-hidden="true"]'))
    assert.ok(option.classList.contains("hover:bg-wefit-lime"))
  }
  const signOut = within(modal).getByRole("button", { name: "Sign Out" })
  const sidebarSignOut = screen
    .getAllByText("Sign Out")
    .find((text) => text.closest("[inert]"))
  assert.ok(sidebarSignOut)
  assert.ok(signOut.classList.contains("border-wefit-coral/50"))
  assert.equal(
    signOut.getAttribute("data-variant"),
    sidebarSignOut.closest("button")?.getAttribute("data-variant")
  )
  assert.ok(
    modal
      .closest("[data-slot=dialog-content]")
      ?.className.includes("ellipse_at_100%_0%")
  )
  assert.ok(screen.getByText("Background action").closest("[inert]"))
  fireEvent.keyDown(modal, { key: "Escape" })
  assert.ok(screen.getByRole("dialog", { name: "Verify your identity" }))
  assert.ok(!within(modal).queryByLabelText(/email|password/i))
})

const { ReauthenticationProvider } =
  await import("../components/auth/reauthentication")
const { ReauthenticationSetup } =
  await import("../components/auth/reauthentication-setup")
const { SignOutProvider } =
  await import("../components/overview/signout-button")
const { requestReauthentication, reauthenticationMessage } =
  await import("../lib/reauthentication-client")
const { reauthenticationMethods } =
  await import("../lib/reauthentication-contract")

function renderReauthentication(required: boolean, children?: React.ReactNode) {
  return render(
    <SignOutProvider>
      <ReauthenticationProvider required={required}>
        {children}
      </ReauthenticationProvider>
    </SignOutProvider>
  )
}

function reauthenticationService(
  t: TestContext,
  reply: (
    input: Record<string, unknown>,
    url: string
  ) => Response | Promise<Response>
) {
  return t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) =>
      reply(JSON.parse(String(options.body)), url)
  )
}

for (const source of ["list", "action"] as const) {
  test(`freshness rejection from a waitlist ${source} opens the modal without replaying the request`, async (t) => {
    t.after(cleanup)
    let calls = 0
    reauthenticationService(t, (input, url) => {
      if (url === "/api/reauthenticate") return Response.json({ methods: [] })
      if (source === "action") assert.equal(input.action, "patch")
      calls++
      return Response.json(
        { error: "reauthentication_required" },
        { status: 403 }
      )
    })
    renderReauthentication(
      false,
      <WaitlistDashboard
        initial={{ page: list([entry]), error: null, asOf: 0 }}
        permissions={permissions}
        metrics={undefined}
      />
    )
    if (source === "action") {
      await openEntry()
      press("Mark as joined")
      field("Full WhatsApp number", entry.whatsapp_number)
      submitFrom("Full WhatsApp number")
    } else press("Joined group")
    await screen.findByText(/No reauthentication methods are set up/)
    assert.equal(calls, 1)
    assert.ok(!screen.queryByRole("table"))
    assert.ok(!screen.queryByRole("dialog", { name: "Waitlist entry" }))
  })
}

test("the modal retries method discovery and keeps the lock after an incorrect code", async (t) => {
  t.after(cleanup)
  let loads = 0
  let verifies = 0
  const reload = mock.fn()
  Object.defineProperty(globalThis, "location", {
    value: { reload },
    configurable: true,
  })
  t.after(() => Reflect.deleteProperty(globalThis, "location"))
  const pending = pendingResponse()
  reauthenticationService(t, (input) => {
    if (input.action === "methods") {
      return ++loads === 1
        ? Response.json({ error: "unavailable" }, { status: 503 })
        : Response.json({ methods: ["totp"] })
    }
    assert.equal(input.action, "verify_totp")
    if (++verifies === 1) {
      assert.deepEqual(input, { action: "verify_totp", code: "012345" })
      return pending.promise
    }
    assert.deepEqual(input, { action: "verify_totp", code: "123456" })
    return Response.json({ result: "reauthenticated" })
  })
  renderReauthentication(true)
  assert.ok(
    !screen.queryByRole("button", { name: "Retry verification options" })
  )
  await screen.findByRole("button", { name: "Authenticator app" })
  assert.equal(loads, 2)
  press("Authenticator app")
  press("Authenticator app")
  assert.ok(!screen.queryByLabelText("Authenticator code"))
  press("Authenticator app")
  field("Authenticator code", "12")
  submitFrom("Authenticator code")
  assert.equal(verifies, 0)
  field("Authenticator code", "012345")
  const form = screen.getByLabelText("Authenticator code").closest("form")
  assert.ok(form)
  act(() => {
    fireEvent.submit(form)
    fireEvent.submit(form)
  })
  assert.equal(verifies, 1)
  await act(() =>
    pending.resolve(Response.json({ error: "incorrect_code" }, { status: 401 }))
  )
  await screen.findByText(/This code didn’t work/)
  assert.ok(screen.getByRole("dialog", { name: "Verify your identity" }))
  field("Authenticator code", "123456")
  submitFrom("Authenticator code")
  await waitFor(() => assert.equal(reload.mock.callCount(), 1))
})

test("the modal verifies with the password and an authenticator code when no secret was saved", async (t) => {
  t.after(cleanup)
  const reload = mock.fn()
  Object.defineProperty(globalThis, "location", {
    value: { reload },
    configurable: true,
  })
  t.after(() => Reflect.deleteProperty(globalThis, "location"))
  const flow = "F".repeat(43)
  const next = "G".repeat(43)
  const steps: unknown[] = []
  reauthenticationService(t, (input) => {
    if (input.action === "methods")
      return Response.json({ methods: ["password_totp"] })
    steps.push(input)
    if (input.action === "password_totp")
      return Response.json({ step: "password", flow_id: flow })
    if (input.action === "verify_password")
      return input.password === "wrong-password"
        ? Response.json({ error: "incorrect_password" }, { status: 401 })
        : Response.json({ step: "totp", flow_id: next })
    return Response.json({ result: "reauthenticated" })
  })
  renderReauthentication(true)
  await screen.findByRole("button", { name: "Password + Authenticator code" })
  assert.ok(!screen.queryByRole("button", { name: "Authenticator app" }))
  press("Password + Authenticator code")
  press("Password + Authenticator code")
  assert.ok(!screen.queryByLabelText("Password"))
  press("Password + Authenticator code")
  for (const label of ["Password", "Authenticator code"]) {
    const input = screen.getByLabelText(label) as HTMLInputElement
    assert.ok(input.classList.contains("rounded-full"))
    assert.ok(
      input
        .closest('[data-slot="field-content"]')
        ?.classList.contains("has-[:placeholder-shown]:border-wefit-lime")
    )
    assert.ok(input.labels?.[0]?.classList.contains("font-bold"))
  }
  assert.ok(
    screen
      .getByRole("button", { name: "Verify" })
      .classList.contains("hover:bg-wefit-coral")
  )
  submitFrom("Authenticator code")
  field("Password", "wrong-password")
  field("Authenticator code", "12")
  submitFrom("Authenticator code")
  assert.equal(steps.length, 0)
  field("Authenticator code", "012345")
  submitFrom("Authenticator code")
  await screen.findByText(/That password didn’t match/)
  assert.ok(screen.getByRole("dialog", { name: "Verify your identity" }))
  field("Password", "right-password")
  submitFrom("Authenticator code")
  await waitFor(() => assert.equal(reload.mock.callCount(), 1))
  assert.deepEqual(steps.slice(-3), [
    { action: "password_totp" },
    { action: "verify_password", flow_id: flow, password: "right-password" },
    { action: "verify_authenticator", flow_id: next, code: "012345" },
  ])
})

test("the modal sends a WebAuthn assertion after a passkey is selected", async (t) => {
  t.after(cleanup)
  class Credential {
    static parseRequestOptionsFromJSON(options: object) {
      return options
    }
    toJSON() {
      return assertion
    }
  }
  const reload = mock.fn()
  Object.defineProperty(globalThis, "location", {
    value: { reload },
    configurable: true,
  })
  Object.defineProperty(globalThis, "PublicKeyCredential", {
    value: Credential,
    configurable: true,
  })
  const get = mock.fn(async () => new Credential())
  Object.defineProperty(navigator, "credentials", {
    value: { get },
    configurable: true,
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, "location")
    Reflect.deleteProperty(globalThis, "PublicKeyCredential")
    Reflect.deleteProperty(navigator, "credentials")
  })
  let cancelled = true
  get.mock.mockImplementation(async () => {
    if (cancelled) throw new DOMException("Cancelled", "NotAllowedError")
    return new Credential()
  })
  reauthenticationService(t, (input) => {
    if (input.action === "methods")
      return Response.json({ methods: ["passkey"] })
    if (input.action === "passkey") return Response.json(challenge)
    assert.deepEqual(input, {
      action: "verify_passkey",
      flow_id,
      credential: assertion,
    })
    return Response.json({ result: "reauthenticated" })
  })
  renderReauthentication(true)
  await screen.findByRole("button", { name: "Use passkey" })
  press("Use passkey")
  await screen.findByText(/The passkey prompt did not complete/)
  assert.equal(reload.mock.callCount(), 0)
  cancelled = false
  press("Use passkey")
  await waitFor(() => assert.equal(reload.mock.callCount(), 1))
})

test("profile authenticator setup handles rejected and confirmed codes and hides the seed after setup", async (t) => {
  t.after(cleanup)
  reauthenticationService(t, (input) => {
    if (input.action === "methods")
      return Response.json({ methods: ["passkey"] })
    if (input.action === "setup_totp")
      return Response.json({ secret: "A".repeat(32) })
    assert.equal(input.action, "confirm_totp")
    return input.code === "123456"
      ? Response.json({ result: "enabled" })
      : Response.json({ error: "incorrect_code" }, { status: 401 })
  })
  render(<ReauthenticationSetup email="staff@example.com" />)
  await screen.findByRole("button", { name: "Set up authenticator" })
  press("Set up authenticator")
  await screen.findByText("A".repeat(32))
  press("Cancel setup")
  assert.ok(!screen.queryByText("A".repeat(32)))
  press("Set up authenticator")
  await screen.findByLabelText("Authenticator code")
  field("Authenticator code", "123457")
  submitFrom("Authenticator code")
  await screen.findByText(/This code didn’t work/)
  field("Authenticator code", "123456")
  submitFrom("Authenticator code")
  await screen.findByText(/Authenticator app is ready/)
  assert.ok(!screen.queryByText("A".repeat(32)))
})

test("profile setup shows when enrollment status could not be read", async (t) => {
  t.after(cleanup)
  reauthenticationService(t, () => Response.json({}, { status: 503 }))
  render(<ReauthenticationSetup email="staff@example.com" />)
  await screen.findByText(/Couldn’t check authenticator setup/)
  assert.ok(!screen.queryByRole("button", { name: "Set up authenticator" }))
})

test("the reauthentication client handles missing refusal codes and invalid responses", async (t) => {
  let response = Response.json({}, { status: 502 })
  reauthenticationService(t, () => response.clone())
  const methods = () =>
    requestReauthentication({ action: "methods" }, reauthenticationMethods)
  await assert.rejects(methods, {
    message: "Verification is currently unavailable. Try again.",
  })
  response = Response.json({ methods: ["unsupported"] })
  await assert.rejects(methods, (error) => {
    assert.equal(
      reauthenticationMessage(error),
      "Verification is currently unavailable. Try again."
    )
    return true
  })
})

for (const status of [200, 503]) {
  test(`method discovery ignores a late ${status} reply after unmount`, async (t) => {
    const response = pendingResponse()
    const fetcher = reauthenticationService(t, () => response.promise)
    const view = renderReauthentication(true)
    view.unmount()
    assert.equal(fetcher.mock.calls[0]?.arguments[1]?.signal?.aborted, true)
    await act(() =>
      response.resolve(
        Response.json(
          status === 200 ? { methods: ["passkey"] } : { error: "unavailable" },
          { status }
        )
      )
    )
    assert.ok(!screen.queryByRole("dialog"))
  })
}

test("a fully expired session still offers sign-in from a waitlist action", async (t) => {
  service(t, () => Response.json({ error: "session_expired" }, { status: 401 }))
  admissionDialog(t)
  field("Full WhatsApp number", entry.whatsapp_number)
  submitFrom("Full WhatsApp number")
  const signIn = await screen.findByRole("link", { name: "Sign in" })
  assert.equal(signIn.getAttribute("href"), "/signin")
})

for (const status of [401, 503]) {
  test(`MFA discovery keeps the modal locked and offers Sign Out after a ${status} response`, async (t) => {
    t.after(cleanup)
    const requests = reauthenticationService(t, () =>
      Response.json(
        { error: status === 401 ? "session_expired" : "unavailable" },
        { status }
      )
    )
    renderReauthentication(true)
    const dialog = await screen.findByRole("dialog", {
      name: "Verify your identity",
    })
    await within(dialog).findByRole("alert")
    assert.ok(within(dialog).getByRole("button", { name: "Sign Out" }))
    assert.equal(within(dialog).getAllByRole("button").length, 1)
    assert.equal(requests.mock.callCount(), status === 401 ? 1 : 2)
  })
}
