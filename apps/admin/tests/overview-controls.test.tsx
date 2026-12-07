import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mock, test } from "node:test"
import type { ReactElement } from "react"

import { JSDOM } from "jsdom"

const dom = new JSDOM("", {
  url: "http://localhost:3001/",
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
dom.window.matchMedia = (media) => ({
  matches: media === "(prefers-reduced-motion: no-preference)",
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => true,
})

const nextImage = createRequire(import.meta.url)(
  "next/image"
) as typeof import("next/image")
mock.module("next/image", { defaultExport: nextImage.default })

const {
  act,
  cleanup,
  fireEvent,
  render: renderComponent,
  screen,
  waitFor,
  within,
} = await import("@testing-library/react")
const { gsap } = await import("gsap")
const { toast } = await import("react-toastify")
const { OverviewSidebar } =
  await import("../components/overview/overview-sidebar")
const { OverviewToolbar } =
  await import("../components/overview/overview-toolbar")
const { SignOutButton, SignOutProvider } =
  await import("../components/overview/signout-button")

function render(element: ReactElement) {
  return renderComponent(element, { wrapper: SignOutProvider })
}

const viewer = { initial: "T" }
const notice = { created_at: "2026-12-06T09:00:00Z" }

test("the sidebar toggle changes the visible branding and expanded state", (t) => {
  t.after(cleanup)
  render(<OverviewSidebar>Overview navigation</OverviewSidebar>)
  const toggle = screen.getByRole("button", { name: "Toggle sidebar" })
  const sidebar = screen.getByRole("complementary", { name: "Admin sidebar" })
  const logo = () => within(sidebar).getByRole("img", { name: "WeFit" })
  assert.equal(toggle.getAttribute("aria-controls"), "overview-sidebar")
  assert.equal(toggle.getAttribute("aria-expanded"), "true")
  assert.equal(logo().getAttribute("src"), "/signin/wefit-logo.webp")
  fireEvent.click(toggle)
  assert.equal(toggle.getAttribute("aria-expanded"), "false")
  assert.equal(logo().getAttribute("src"), "/wefit-icon.png")
  assert.ok(logo().classList.contains("rounded-[10px]"))
  assert.ok(within(sidebar).getByRole("button", { name: "Sign Out" }))
  fireEvent.click(toggle)
  assert.equal(toggle.getAttribute("aria-expanded"), "true")
  assert.equal(logo().getAttribute("src"), "/signin/wefit-logo.webp")
})

test("the sidebar owns one looping glow tween and releases it on unmount", (t) => {
  t.after(cleanup)
  const { unmount } = render(
    <OverviewSidebar>Overview navigation</OverviewSidebar>
  )
  const sidebar = screen.getByRole("complementary", { name: "Admin sidebar" })
  const glowTweens = () => gsap.getTweensOf(sidebar)

  assert.deepEqual(
    glowTweens().map((tween) => tween.repeat()),
    [-1]
  )
  fireEvent.click(screen.getByRole("button", { name: "Toggle sidebar" }))
  assert.equal(glowTweens().length, 1)

  unmount()
  assert.deepEqual(glowTweens(), [])
})

test("the account menu shows the email initial with Profile disabled and Sign Out enabled", async (t) => {
  t.after(cleanup)
  render(<OverviewToolbar {...viewer} notifications={undefined} />)
  const trigger = screen.getByRole("button", { name: "Account menu" })
  assert.equal(trigger.textContent, "T")
  assert.equal(
    trigger.querySelector(".lucide-chevron-down")?.getAttribute("aria-hidden"),
    "true"
  )
  assert.equal(
    trigger.querySelector('[data-slot="avatar-fallback"]')?.textContent,
    "T"
  )
  fireEvent.click(trigger)
  const account = within(
    await screen.findByRole("menu", { name: "Account menu" })
  )
  const profile = account.getByRole("menuitem", { name: "Profile" })
  assert.equal(profile.getAttribute("aria-disabled"), "true")
  assert.equal(profile.getAttribute("href"), null)
  assert.notEqual(
    account
      .getByRole("menuitem", { name: "Sign Out" })
      .getAttribute("aria-disabled"),
    "true"
  )
  assert.equal(account.getAllByRole("menuitem").length, 2)
})

test("the notification popover distinguishes read and unread notices", async (t) => {
  t.after(cleanup)
  render(
    <OverviewToolbar
      {...viewer}
      notifications={{
        unread_count: 1,
        recent: [
          { ...notice, id: "1", title: "New signup", read: false },
          { ...notice, id: "2", title: "Previous signup", read: true },
        ],
      }}
    />
  )
  fireEvent.click(
    screen.getByRole("button", { name: "Notifications, 1 unread" })
  )
  const panel = within(
    await screen.findByRole("dialog", { name: "Notifications" })
  )
  assert.ok(panel.getByText("New signup").classList.contains("text-white"))
  assert.ok(
    panel
      .getByText("Previous signup")
      .classList.contains("text-wefit-text-secondary")
  )
})

test("the notification popover describes an empty inbox", async (t) => {
  t.after(cleanup)
  render(
    <OverviewToolbar
      {...viewer}
      notifications={{ unread_count: 0, recent: [] }}
    />
  )
  fireEvent.click(
    screen.getByRole("button", { name: "Notifications, 0 unread" })
  )
  const panel = within(
    await screen.findByRole("dialog", { name: "Notifications" })
  )
  assert.ok(panel.getByText("You’re all caught up."))
})

test("the bell and account remain available without overview data", async (t) => {
  t.after(cleanup)
  render(<OverviewToolbar notifications={undefined} />)
  assert.ok(screen.getByRole("button", { name: "Account menu" }))
  fireEvent.click(screen.getByRole("button", { name: "Notifications" }))
  const panel = within(
    await screen.findByRole("dialog", { name: "Notifications" })
  )
  assert.ok(panel.getByText("Notifications are currently unavailable."))
})

test("both Sign Out controls share one in-flight request", async (t) => {
  t.after(cleanup)
  let reply!: (response: Response) => void
  const response = new Promise<Response>((resolve) => {
    reply = resolve
  })
  const request = t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, _options: RequestInit) => response
  )
  const error = t.mock.method(toast, "error", () => "signout")
  render(
    <>
      <OverviewToolbar {...viewer} notifications={undefined} />
      <SignOutButton />
    </>
  )

  const account = screen.getByRole("button", { name: "Account menu" })
  const sidebar = screen.getByRole("button", { name: "Sign Out" })
  fireEvent.click(account)
  const menuItem = await screen.findByRole("menuitem", { name: "Sign Out" })
  act(() => {
    fireEvent.click(menuItem)
    fireEvent.click(sidebar)
  })
  await waitFor(() => assert.equal(sidebar.hasAttribute("data-pending"), true))
  fireEvent.click(account)
  const pendingItem = await screen.findByRole("menuitem", { name: "Sign Out" })
  assert.equal(pendingItem.getAttribute("aria-disabled"), "true")
  assert.equal(request.mock.callCount(), 1)
  const [url, options] = request.mock.calls[0]!.arguments
  assert.equal(url, "/api/signout")
  assert.equal(options?.method, "POST")
  reply(new Response(null, { status: 503 }))
  await waitFor(() => assert.equal(error.mock.callCount(), 1))
  assert.equal(sidebar.hasAttribute("data-pending"), false)
  assert.notEqual(pendingItem.getAttribute("aria-disabled"), "true")
})

test("a Sign Out control requires its provider", (t) => {
  t.after(cleanup)
  assert.throws(
    () => renderComponent(<SignOutButton />),
    /requires a SignOutProvider/
  )
})

for (const [result, shouldRedirect] of [
  [204, true],
  [401, true],
  [503, false],
  [new Error("Connection closed"), false],
] as const) {
  test("sign out handles " + result, async (t) => {
    t.after(cleanup)
    const replace = mock.fn()
    const previous = Object.getOwnPropertyDescriptor(globalThis, "location")
    Object.defineProperty(globalThis, "location", {
      configurable: true,
      value: { replace },
    })
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, "location", previous)
      else Reflect.deleteProperty(globalThis, "location")
    })
    const error = t.mock.method(toast, "error", () => "signout")
    let reply!: () => void
    const response = new Promise<void>((resolve) => {
      reply = resolve
    })
    const request = t.mock.method(globalThis, "fetch", async () => {
      await response
      if (typeof result !== "number") throw result
      return new Response(null, { status: result })
    })

    render(<SignOutButton />)
    const signOut = screen.getByRole("button", { name: "Sign Out" })
    fireEvent.click(signOut)
    await waitFor(() =>
      assert.equal(signOut.hasAttribute("data-pending"), true)
    )
    reply()
    await waitFor(() =>
      assert.equal(signOut.hasAttribute("data-pending"), false)
    )
    assert.equal(request.mock.callCount(), 1)
    if (shouldRedirect) {
      assert.deepEqual(replace.mock.calls[0]?.arguments, ["/signin"])
      assert.equal(error.mock.callCount(), 0)
    } else {
      assert.equal(replace.mock.callCount(), 0)
      assert.deepEqual(error.mock.calls[0]?.arguments, [
        "Sign out is currently unavailable. Try again.",
      ])
    }
  })
}

test("the shared sidebar starts compact on narrow screens and retains its toggle", (t) => {
  t.after(cleanup)
  const previous = dom.window.matchMedia
  t.after(() => {
    dom.window.matchMedia = previous
  })
  dom.window.matchMedia = (media) => ({
    ...previous(media),
    matches: true,
    addEventListener(
      _event: string,
      callback: EventListenerOrEventListenerObject | null
    ) {
      if (typeof callback === "function")
        callback(new dom.window.Event("change"))
    },
  })
  render(<OverviewSidebar>Admin navigation</OverviewSidebar>)
  const toggle = screen.getByRole("button", { name: "Toggle sidebar" })
  assert.equal(toggle.getAttribute("aria-expanded"), "false")
  fireEvent.click(toggle)
  assert.equal(toggle.getAttribute("aria-expanded"), "true")
})

test("crossing 1024 pixels resets the sidebar to the viewport default", (t) => {
  t.after(cleanup)
  const previous = dom.window.matchMedia
  t.after(() => {
    dom.window.matchMedia = previous
  })
  const changes = new dom.window.EventTarget()
  let width = 1024
  dom.window.matchMedia = (query) => {
    const media = previous(query)
    if (query !== "(width < 64rem)") return media
    return {
      ...media,
      matches: width < 1024,
      addEventListener: changes.addEventListener.bind(changes),
      removeEventListener: changes.removeEventListener.bind(changes),
    }
  }
  function resize(nextWidth: number) {
    width = nextWidth
    act(() => {
      changes.dispatchEvent(new dom.window.Event("change"))
    })
  }

  render(<OverviewSidebar>Admin navigation</OverviewSidebar>)
  const toggle = screen.getByRole("button", { name: "Toggle sidebar" })
  const expanded = () => toggle.getAttribute("aria-expanded")
  assert.equal(expanded(), "true")
  fireEvent.click(toggle)
  fireEvent.click(toggle)
  resize(1023)
  assert.equal(expanded(), "false")
  fireEvent.click(toggle)
  resize(800)
  assert.equal(expanded(), "true")
  resize(1024)
  assert.equal(expanded(), "true")
  resize(1023)
  assert.equal(expanded(), "false")
})
