import assert from "node:assert/strict"
import { test } from "node:test"

import { JSDOM } from "jsdom"

const dom = new JSDOM("", {
  url: "http://localhost:3000",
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
  const value = key === "window" ? dom.window : dom.window[key]
  Object.defineProperty(globalThis, key, {
    value,
    configurable: true,
    writable: true,
  })
}
Object.defineProperty(globalThis, "CSS", {
  value: { escape: (value: string) => value },
})
dom.window.matchMedia = (media) => ({
  matches: false,
  media,
  onchange: null,
  addListener() {},
  removeListener() {},
  addEventListener() {},
  removeEventListener() {},
  dispatchEvent: () => true,
})

const { cleanup, fireEvent, render, screen, waitFor, within } =
  await import("@testing-library/react")
const { ToastNotifications } =
  await import("@workspace/ui/components/toast-notifications")
const { WaitlistSignup } =
  await import("../components/waitlist/waitlist-signup")

const challenge = "A".repeat(43)
const proof = "B".repeat(43)
const whatsappUrl =
  "https://wa.me/15005550006?text=Hello%2C%20I%27m%20Ada%20Okafor.%20Please%20add%20me%20to%20the%20WeFit%20waitlist%20group."

test("the signup keeps details behind verification and renders only the successful handoff", async (t) => {
  t.after(cleanup)
  const requests: unknown[] = []
  const responses = [
    Response.json({}, { status: 503 }),
    Response.json({ challenge_id: challenge }, { status: 202 }),
    Response.json({}, { status: 400 }),
    Response.json({ email_verification_token: proof }),
    Response.json({}, { status: 503 }),
    Response.json(
      {
        id: "aaaaaaaa-aaaa-7aaa-8aaa-aaaaaaaaaaaa",
        status: "confirmed",
        whatsapp_url: whatsappUrl,
      },
      { status: 201 }
    ),
  ]
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    requests.push([url, JSON.parse(String(init.body))])
    return responses.shift()!
  })

  render(
    <>
      <WaitlistSignup />
      <ToastNotifications />
    </>
  )
  const notifications = within(
    screen.getByRole("region", { name: "Notifications" })
  )
  const emailForm = screen.getByRole("form", { name: "Join the waitlist" })
  assert.ok(
    screen.getByText(
      "We use your email to verify and confirm your place on the WeFit waitlist."
    )
  )
  assert.equal(screen.queryByText(/Please avoid sharing diagnoses/), null)
  assert.equal(screen.queryByText(/We use your WhatsApp number/), null)
  fireEvent.submit(emailForm)
  await screen.findByText("Enter your email address.")
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "person@example.com" },
  })
  fireEvent.submit(emailForm)
  const unavailable = "We couldn’t complete your request. Please try again."
  await notifications.findByText(unavailable)
  assert.equal(within(emailForm).queryByText(unavailable), null)
  fireEvent.submit(emailForm)

  const verifyForm = await screen.findByRole("form", {
    name: "Verify your email",
  })
  assert.equal(screen.queryByText("WhatsApp number"), null)
  const code = screen.getByLabelText("Verification code")
  fireEvent.change(code, { target: { value: "000000" } })
  fireEvent.submit(verifyForm)
  const rejected =
    "The code is incorrect or expired. Check it or request a new one."
  await notifications.findByText(rejected)
  assert.equal(within(verifyForm).queryByText(rejected), null)
  fireEvent.change(code, { target: { value: "012345" } })
  fireEvent.submit(verifyForm)

  const form = await screen.findByRole("form", {
    name: "Complete your waitlist application",
  })
  fireEvent.submit(form)
  await screen.findByText("Enter a wellness goal.")
  fireEvent.change(screen.getByLabelText("WhatsApp number"), {
    target: { value: "+2348031234567" },
  })
  fireEvent.change(screen.getByLabelText("Full name"), {
    target: { value: "Ada Okafor" },
  })
  fireEvent.change(screen.getByLabelText("Wellness goal"), {
    target: { value: "Walk every morning." },
  })
  fireEvent.submit(form)
  await waitFor(() =>
    assert.equal(notifications.getAllByText(unavailable).length, 2)
  )
  assert.equal(within(form).queryByText(unavailable), null)
  assert.equal(
    screen.queryByRole("heading", { name: "You’re on the WeFit waitlist!" }),
    null
  )
  assert.equal(
    screen.queryByRole("link", { name: "Send WhatsApp request" }),
    null
  )
  fireEvent.submit(form)

  const link = await screen.findByRole("link", {
    name: "Send WhatsApp request",
  })
  assert.equal(link.getAttribute("href"), whatsappUrl)
  await notifications.findByText("You’re on the WeFit waitlist.")
  const card = within(link.parentElement!)
  const confirmation = card.getByRole("heading", {
    name: "You’re on the WeFit waitlist!",
  })
  const invitation = card.getByText(
    "Send us the WhatsApp message so we can add you to the WeFit community. You’ll get quick updates and announcements, plus games, knowledge-sharing, and other fun activities."
  )
  assert.equal(confirmation.nextElementSibling, invitation)
  assert.equal(invitation.nextElementSibling, link)
  assert.deepEqual(requests.slice(0, 4), [
    ["/api/waitlist/email", { email: "person@example.com" }],
    ["/api/waitlist/email", { email: "person@example.com" }],
    ["/api/waitlist/email/verify", { challenge_id: challenge, code: "000000" }],
    ["/api/waitlist/email/verify", { challenge_id: challenge, code: "012345" }],
  ])
  assert.deepEqual(requests[4], requests[5])
})

test("resending reuses the original challenge and the user can change email", async (t) => {
  t.after(cleanup)
  let now = Date.now()
  t.mock.method(Date, "now", () => now)
  const responses = [
    Response.json({ challenge_id: challenge }, { status: 202 }),
    Response.json({}, { status: 429, headers: { "Retry-After": "60" } }),
    Response.json({ challenge_id: challenge }, { status: 202 }),
  ]
  const fetch = t.mock.method(
    globalThis,
    "fetch",
    async (_url: string, _init: RequestInit) => responses.shift()!
  )

  render(
    <>
      <WaitlistSignup />
      <ToastNotifications />
    </>
  )
  const notifications = within(
    screen.getByRole("region", { name: "Notifications" })
  )
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "person@example.com" },
  })
  fireEvent.submit(screen.getByRole("form", { name: "Join the waitlist" }))
  const resend = await screen.findByRole("button", { name: "Resend code" })
  fireEvent.click(resend)
  await notifications.findByText(/Wait at least 60 seconds/)
  assert.equal(fetch.mock.callCount(), 1)
  now += 60_000
  fireEvent.click(resend)
  await notifications.findByText("Too many attempts. Try again in 1 minute(s).")
  fireEvent.click(resend)
  await notifications.findByText("A new code was requested. Check your email.")
  assert.deepEqual(
    JSON.parse(String(fetch.mock.calls[2]?.arguments[1]?.body)),
    {
      email: "person@example.com",
      challenge_id: challenge,
    }
  )
  fireEvent.click(screen.getByRole("button", { name: "Change email" }))
  await waitFor(() => {
    assert.equal(
      (screen.getByLabelText("Email address") as HTMLInputElement).value,
      "person@example.com"
    )
  })
})

test("an email already on the waitlist is announced as a success", async (t) => {
  t.after(cleanup)
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({}, { status: 409 })
  )

  render(
    <>
      <WaitlistSignup />
      <ToastNotifications />
    </>
  )
  const notifications = within(
    screen.getByRole("region", { name: "Notifications" })
  )
  fireEvent.change(screen.getByLabelText("Email address"), {
    target: { value: "person@example.com" },
  })
  fireEvent.submit(screen.getByRole("form", { name: "Join the waitlist" }))
  const message = await notifications.findByText(
    "Congratulations, you are already in the waitlist"
  )
  const toast = message.closest(".Toastify__toast")!
  assert.ok(toast.classList.contains("Toastify__toast--success"))
  assert.equal(toast.getAttribute("role"), "status")
})

test("the client presents the agreed errors for duplicate, invalid, and throttled requests", async (t) => {
  const { submitWaitlistDetails, waitlistErrorMessage } =
    await import("../lib/waitlist-client")
  const replies = [
    [409, "Congratulations, you are already in the waitlist"],
    [422, "Check your details."],
    [429, "Too many attempts. Please wait before trying again."],
  ] as const
  for (const [status, message] of replies) {
    const fetch = t.mock.method(globalThis, "fetch", async () =>
      Response.json({}, { status })
    )
    await assert.rejects(
      submitWaitlistDetails(proof, {
        full_name: "Ada Okafor",
        whatsapp_number: "+2348031234567",
        wellness_goal: "Walk each morning.",
      }),
      (error: unknown) =>
        waitlistErrorMessage(
          error,
          "Verify your email.",
          "Check your details."
        ) === message
    )
    fetch.mock.restore()
  }
})
