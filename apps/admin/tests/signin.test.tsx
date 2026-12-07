import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mock, test, type TestContext } from "node:test"

import { JSDOM } from "jsdom"

const dom = new JSDOM("", {
  url: "http://localhost:3001/signin",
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
  matches: false,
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
mock.module("next/image", { cache: false, defaultExport: nextImage.default })

const replaceRoute = mock.fn<(path: string) => void>()
mock.module("next/navigation", {
  namedExports: { useRouter: () => ({ replace: replaceRoute }) },
})

const { act, cleanup, fireEvent, render, screen, waitFor, within } =
  await import("@testing-library/react")
const { toast } = await import("react-toastify")
const { ToastNotifications } =
  await import("@workspace/ui/components/toast-notifications")
const { default: SigninPage } = await import("../app/signin/page")

test("signin shows the original logo and two separate artwork layers", (t) => {
  t.after(cleanup)
  render(<SigninPage />)

  assert.ok(screen.getByRole("heading", { name: "Sign in to WeFit Admin" }))
  assert.equal(
    screen.getByRole("img", { name: "WeFit" }).getAttribute("src"),
    "/signin/wefit-logo.webp"
  )
  for (const path of ["/signin/glows.webp", "/signin/portrait.webp"]) {
    assert.ok(document.querySelector('img[alt=""][src="' + path + '"]'))
  }
})

const totpChallenge = { result: "code_required", flow_id: "T".repeat(43) }

type Reply = Response | Error

function mockSignin(t: TestContext, reply: Reply) {
  return t.mock.method(globalThis, "fetch", async () => {
    if (reply instanceof Error) throw reply
    return reply
  })
}

function mockToasts(t: TestContext) {
  return {
    error: t.mock.method(toast, "error", () => "error"),
    success: t.mock.method(toast, "success", () => "success"),
    warning: t.mock.method(toast, "warning", () => "warning"),
  }
}

function renderSignin(t: TestContext) {
  t.after(cleanup)
  render(
    <>
      <SigninPage />
      <ToastNotifications />
    </>
  )
}

function notifications() {
  return within(screen.getByRole("region", { name: "Notifications" }))
}

function renderForm(t: TestContext) {
  renderSignin(t)
  return {
    form: screen.getByRole("form", { name: "Admin signin" }),
    email: screen.getByLabelText("Work email"),
  }
}

async function usePassword() {
  fireEvent.click(
    screen.getByRole("button", { name: "Use password + authenticator code" })
  )
  return screen.findByLabelText("Password")
}

test("the password visibility control preserves the value and remasks on return", async (t) => {
  const fetch = mockSignin(t, Response.json(totpChallenge))
  renderForm(t)
  const input = await usePassword()
  assert.equal(input.getAttribute("type"), "password")
  fireEvent.change(input, { target: { value: " Test credential " } })

  fireEvent.click(screen.getByRole("button", { name: "Show password" }))
  assert.equal(input.getAttribute("type"), "text")
  assert.equal((input as HTMLInputElement).value, " Test credential ")
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }))
  assert.equal(input.getAttribute("type"), "password")

  fireEvent.click(screen.getByRole("button", { name: "Show password" }))
  fireEvent.click(screen.getByRole("button", { name: "Use passkey instead" }))
  assert.equal((await usePassword()).getAttribute("type"), "password")
  assert.equal(fetch.mock.callCount(), 0)
})

for (const [label, value] of [
  ["a short", "x".repeat(7)],
  ["an overlong", "x".repeat(33)],
] as const) {
  test(`signin displays an inline error for ${label} password before calling the API`, async (t) => {
    const fetch = mockSignin(t, Response.json(totpChallenge))
    const { form, email } = renderForm(t)
    fireEvent.change(email, { target: { value: "staff@example.org" } })
    const input = await usePassword()
    fireEvent.change(input, { target: { value } })
    fireEvent.submit(form)

    await screen.findByText("Use 8 to 32 characters.")
    assert.equal(input.getAttribute("aria-invalid"), "true")
    assert.equal(fetch.mock.callCount(), 0)
  })
}

test("signin counts each emoji in a password as one character, like the API", async (t) => {
  mockToasts(t)
  const fetch = mockSignin(t, Response.json(totpChallenge))
  const { form, email } = renderForm(t)
  fireEvent.change(email, { target: { value: "staff@example.org" } })
  fireEvent.change(await usePassword(), {
    target: { value: "🙂".repeat(32) },
  })
  fireEvent.submit(form)

  await waitFor(() => assert.equal(fetch.mock.callCount(), 1))
})

function sentBody(fetch: {
  mock: { calls: readonly { arguments: readonly unknown[] }[] }
}) {
  const [path, options] = fetch.mock.calls[0]!.arguments as [
    string,
    RequestInit,
  ]
  assert.equal(path, "/api/signin")
  assert.equal(options.method, "POST")
  assert.equal(options.credentials, "omit")
  assert.equal(options.redirect, "error")
  return JSON.parse(String(options.body)) as unknown
}

test("signin validates the work email before calling the API", async (t) => {
  const toasts = mockToasts(t)
  const fetch = mockSignin(t, Response.json({ result: "passkey_ready" }))
  const { form, email } = renderForm(t)

  fireEvent.submit(form)
  await screen.findByText("Enter a valid work email address.")

  assert.equal(email.getAttribute("aria-invalid"), "true")
  assert.equal(fetch.mock.callCount(), 0)
  assert.equal(toasts.error.mock.callCount(), 0)
})

const challenge = {
  result: "passkey_ready",
  flow_id: "A".repeat(43),
  public_key: { challenge: "YWJj" },
}
const assertion = {
  id: "YWJj",
  rawId: "YWJj",
  type: "public-key",
  clientExtensionResults: {},
  response: {
    clientDataJSON: "YWJj",
    authenticatorData: "YWJj",
    signature: "YWJj",
  },
}

function installAuthenticator(
  t: TestContext,
  outcome: "assertion" | "cancel" | "empty"
) {
  class TestCredential {
    static parseRequestOptionsFromJSON(options: unknown) {
      assert.deepEqual(options, challenge.public_key)
      return { challenge: Uint8Array.of(97, 98, 99) }
    }
    toJSON() {
      return assertion
    }
  }
  Object.defineProperty(globalThis, "PublicKeyCredential", {
    configurable: true,
    value: TestCredential,
  })
  Object.defineProperty(navigator, "credentials", {
    configurable: true,
    value: {
      async get() {
        if (outcome === "cancel") throw new DOMException("", "NotAllowedError")
        return outcome === "empty" ? null : new TestCredential()
      },
    },
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, "PublicKeyCredential")
    Reflect.deleteProperty(navigator, "credentials")
  })
}

test("the passkey assertion is verified before redirecting to Overview", async (t) => {
  installAuthenticator(t, "assertion")
  replaceRoute.mock.resetCalls()
  let finishVerification!: (response: Response) => void
  const verification = new Promise<Response>((resolve) => {
    finishVerification = resolve
  })
  const fetch = t.mock.method(globalThis, "fetch", async (path: string) =>
    path === "/api/signin" ? Response.json(challenge) : verification
  )
  const { form, email } = renderForm(t)

  fireEvent.change(email, { target: { value: " staff@wefitwow.com " } })
  fireEvent.submit(form)

  await notifications().findByText("Verifying passkey…")
  assert.equal(replaceRoute.mock.callCount(), 0)
  assert.deepEqual(sentBody(fetch), {
    email: "staff@wefitwow.com",
    method: "passkey",
  })
  const [path, options] = fetch.mock.calls[1]!.arguments as unknown as [
    string,
    RequestInit,
  ]
  assert.equal(path, "/api/signin/complete")
  assert.equal(options.credentials, "same-origin")
  assert.deepEqual(JSON.parse(String(options.body)), {
    step: "passkey",
    flow_id: challenge.flow_id,
    credential: assertion,
  })
  finishVerification(Response.json({ result: "authenticated" }))
  await waitFor(() =>
    assert.deepEqual(replaceRoute.mock.calls[0]?.arguments, ["/"])
  )
})

for (const [outcome, result, message] of [
  [
    "cancel",
    undefined,
    "Passkey signin was cancelled or timed out. Try again or use password + authenticator code.",
  ],
  [
    "empty",
    undefined,
    "No passkey was selected. Try again or use password + authenticator code.",
  ],
  [
    "unsupported",
    undefined,
    "This browser can’t open the passkey prompt. Use password + authenticator code.",
  ],
  [
    "assertion",
    Response.json({ error: "no_staff_access" }, { status: 403 }),
    "This account has no staff access.",
  ],
  [
    "assertion",
    Response.json({ error: "rejected" }, { status: 401 }),
    "We couldn’t verify your passkey. Try again or use password + authenticator code.",
  ],
  [
    "assertion",
    Response.json({ error: "unavailable" }, { status: 503 }),
    "Admin signin is currently unavailable.",
  ],
  [
    "assertion",
    Response.json({ result: "unexpected" }),
    "Admin signin is currently unavailable.",
  ],
  ["assertion", Response.json(null), "Admin signin is currently unavailable."],
  ["assertion", Response.json({}), "Admin signin is currently unavailable."],
] as const) {
  test(
    "passkey signin remains on the form after " +
      (result?.status ?? outcome) +
      ": " +
      message,
    async (t) => {
      if (outcome !== "unsupported") installAuthenticator(t, outcome)
      replaceRoute.mock.resetCalls()
      const fetch = t.mock.method(globalThis, "fetch", async (path: string) =>
        path === "/api/signin" ? Response.json(challenge) : result!
      )
      const { form, email } = renderForm(t)
      fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
      fireEvent.submit(form)
      await notifications().findByText(message)
      assert.equal(fetch.mock.callCount(), result ? 2 : 1)
      assert.equal(replaceRoute.mock.callCount(), 0)
      fireEvent.click(
        screen.getByRole("button", {
          name: "Use password + authenticator code",
        })
      )
      assert.ok(await screen.findByLabelText("Password"))
      assert.equal(within(form).queryByText(message), null)
    }
  )
}

test("a passkey start without a passkey explains how to set one up", async (t) => {
  const toasts = mockToasts(t)
  mockSignin(t, Response.json({ result: "setup_passkey" }))
  const { form, email } = renderForm(t)

  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  fireEvent.submit(form)

  await waitFor(() => assert.equal(toasts.warning.mock.callCount(), 1))
  assert.deepEqual(toasts.warning.mock.calls[0]?.arguments, [
    "No passkey is set up for this email. Sign in with your password and authenticator code, then add a passkey. No account? Contact a super admin.",
  ])
})

test("a failed passkey start keeps the user on signin", async (t) => {
  replaceRoute.mock.resetCalls()
  const fetch = mockSignin(t, new Response(null, { status: 503 }))
  const { form, email } = renderForm(t)

  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  fireEvent.submit(form)

  await notifications().findByText("Admin signin is currently unavailable.")
  assert.equal(fetch.mock.callCount(), 1)
  assert.equal(replaceRoute.mock.callCount(), 0)
})

async function atCodeStep(
  t: TestContext,
  complete?: () => Response | Promise<Response>
) {
  const success = t.mock.method(toast, "success", () => "success")
  const fetch = t.mock.method(globalThis, "fetch", async (path: string) =>
    path === "/api/signin" ? Response.json(totpChallenge) : complete!()
  )
  const { form, email } = renderForm(t)
  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  fireEvent.change(await usePassword(), {
    target: { value: " Str0ng!Password " },
  })
  fireEvent.submit(form)
  const code = await screen.findByLabelText("Authenticator code")
  return { success, fetch, form, email, code }
}

test("the password step shows only the password until the API confirms an authenticator", async (t) => {
  mockToasts(t)
  renderForm(t)

  await usePassword()

  assert.equal(screen.queryByLabelText("Authenticator code"), null)
  assert.ok(screen.getByRole("button", { name: "Continue with password" }))
})

test("a correct password with an authenticator moves on to the code step", async (t) => {
  const { success, fetch } = await atCodeStep(t)

  assert.deepEqual(sentBody(fetch), {
    email: "staff@wefitwow.com",
    method: "password_totp",
    password: " Str0ng!Password ",
  })
  assert.deepEqual(success.mock.calls[0]?.arguments, [
    "Password accepted. Enter the 6-digit code from your authenticator app.",
    { role: "status" },
  ])
  assert.equal(screen.queryByLabelText("Password"), null)
  assert.ok(screen.getByRole("button", { name: "Sign in" }))
  assert.equal(
    screen.queryByRole("button", { name: "Continue with password" }),
    null
  )
})

test("the code step stops invalid codes before making a request", async (t) => {
  const { fetch, form, code } = await atCodeStep(t)

  fireEvent.change(code, { target: { value: "12a45" } })
  fireEvent.submit(form)
  await screen.findByText("Enter the 6-digit code from your authenticator app.")
  assert.equal(code.getAttribute("aria-invalid"), "true")
  assert.equal(fetch.mock.callCount(), 1)
})

test("the authenticator code is verified before redirecting to Overview", async (t) => {
  replaceRoute.mock.resetCalls()
  let finishVerification!: (response: Response) => void
  const verification = new Promise<Response>((resolve) => {
    finishVerification = resolve
  })
  const { fetch, form, code } = await atCodeStep(t, () => verification)

  fireEvent.change(code, { target: { value: "012345" } })
  fireEvent.submit(form)
  await notifications().findByText("Verifying authenticator code…")
  assert.equal(replaceRoute.mock.callCount(), 0)
  const [path, options] = fetch.mock.calls[1]!.arguments as unknown as [
    string,
    RequestInit,
  ]
  assert.equal(path, "/api/signin/complete")
  assert.equal(options.credentials, "same-origin")
  assert.deepEqual(JSON.parse(String(options.body)), {
    step: "totp",
    flow_id: totpChallenge.flow_id,
    code: "012345",
  })
  finishVerification(Response.json({ result: "authenticated" }))
  await waitFor(() =>
    assert.deepEqual(replaceRoute.mock.calls[0]?.arguments, ["/"])
  )
})

for (const [status, message] of [
  [
    401,
    "The authenticator code was incorrect or the signin expired. Enter your password to try again.",
  ],
  [403, "This account has no staff access."],
  [503, "Admin signin is currently unavailable."],
] as const) {
  test(`authenticator completion keeps the user on signin after ${status}`, async (t) => {
    replaceRoute.mock.resetCalls()
    const { form, code } = await atCodeStep(
      t,
      () => new Response(null, { status })
    )
    fireEvent.change(code, { target: { value: "012345" } })
    fireEvent.submit(form)
    const feedback = await notifications().findByText(message)
    assert.ok(feedback.closest('[role="alert"]'))
    assert.equal(within(form).queryByText(message), null)
    const password = (await screen.findByLabelText(
      "Password"
    )) as HTMLInputElement
    assert.equal(password.value, "")
    assert.equal(screen.queryByLabelText("Authenticator code"), null)
    assert.equal(replaceRoute.mock.callCount(), 0)

    fireEvent.change(password, { target: { value: "Str0ng!Password" } })
    fireEvent.submit(form)
    const newCode = (await screen.findByLabelText(
      "Authenticator code"
    )) as HTMLInputElement
    assert.equal(newCode.value, "")
  })
}

test("changing the email or the method returns to the password step", async (t) => {
  const { email } = await atCodeStep(t)

  fireEvent.change(email, { target: { value: "other@wefitwow.com" } })
  assert.ok(await screen.findByLabelText("Password"))
  assert.equal(screen.queryByLabelText("Authenticator code"), null)
})

test("switching to passkey and back returns to the password step", async (t) => {
  await atCodeStep(t)

  fireEvent.click(screen.getByRole("button", { name: "Use passkey instead" }))
  assert.ok(await usePassword())
  assert.equal(screen.queryByLabelText("Authenticator code"), null)
})

test("a correct password without an authenticator explains how to add one", async (t) => {
  const toasts = mockToasts(t)
  mockSignin(t, Response.json({ result: "setup_totp" }))
  const { form, email } = renderForm(t)

  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  fireEvent.change(await usePassword(), {
    target: { value: "Str0ng!Password" },
  })
  fireEvent.submit(form)

  await waitFor(() => assert.equal(toasts.warning.mock.callCount(), 1))
  assert.deepEqual(toasts.warning.mock.calls[0]?.arguments, [
    "No authenticator app is set up for this account. Sign in with your passkey, then add an authenticator app.",
  ])
})

test("the password method needs a password before calling the API", async (t) => {
  mockToasts(t)
  const fetch = mockSignin(t, Response.json(totpChallenge))
  const { form, email } = renderForm(t)

  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  const password = await usePassword()
  fireEvent.submit(form)

  await screen.findByText("Enter your password.")
  assert.equal(password.getAttribute("aria-invalid"), "true")
  assert.equal(fetch.mock.callCount(), 0)
})

for (const [label, reply, message] of [
  [
    "wrong details",
    Response.json({ error: "rejected" }, { status: 401 }),
    "The email or password is incorrect.",
  ],
  [
    "no account for the email",
    Response.json({ error: "account_not_found" }, { status: 404 }),
    "No account uses this email. Ask a super admin for an invitation.",
  ],
  [
    "a wrong password",
    Response.json({ error: "incorrect_password" }, { status: 401 }),
    "That password is incorrect. Try again.",
  ],
  [
    "a suspended account",
    Response.json({ error: "account_suspended" }, { status: 403 }),
    "This account is suspended. Contact a super admin.",
  ],
  [
    "an account that can't sign in",
    Response.json({ error: "account_unavailable" }, { status: 403 }),
    "This account can't sign in right now. Contact a super admin.",
  ],
  [
    "unfinished setup",
    Response.json({ error: "setup_incomplete" }, { status: 409 }),
    "This account's setup isn't finished. Use your invitation link to finish it.",
  ],
  [
    "recovery in progress",
    Response.json({ error: "recovery_in_progress" }, { status: 409 }),
    "Account recovery is in progress for this account. Contact a super admin.",
  ],
  [
    "an expired sign-in",
    Response.json({ error: "sign_in_expired" }, { status: 401 }),
    "This sign-in expired. Start again.",
  ],
  [
    "a passkey that couldn't be verified",
    Response.json({ error: "passkey_not_verified" }, { status: 401 }),
    "Your passkey couldn't be verified. Try again or use password + authenticator code.",
  ],
  [
    "a wrong authenticator code",
    Response.json({ error: "incorrect_code" }, { status: 401 }),
    "That authenticator code is incorrect or has expired. Enter your password to try again.",
  ],
  [
    "an unknown code",
    Response.json({ error: "made_up" }, { status: 404 }),
    "Admin signin is currently unavailable.",
  ],
  [
    "an error body that is not JSON",
    new Response("oops", { status: 404 }),
    "Admin signin is currently unavailable.",
  ],
  [
    "invalid input",
    Response.json({ error: "invalid_request" }, { status: 422 }),
    "Check what you entered and try again.",
  ],
  [
    "a rate limit",
    Response.json(
      { error: "rate_limited" },
      { status: 429, headers: { "retry-after": "30" } }
    ),
    "Too many attempts. Try again in 30 seconds.",
  ],
  [
    "a rate limit without a wait",
    Response.json({ error: "rate_limited" }, { status: 429 }),
    "Too many attempts. Please wait before trying again.",
  ],
  [
    "an unavailable API",
    Response.json({ error: "unavailable" }, { status: 503 }),
    "Admin signin is currently unavailable.",
  ],
  [
    "an unexpected answer",
    Response.json({ result: "authenticated" }),
    "Admin signin is currently unavailable.",
  ],
  [
    "a network failure",
    new TypeError("fetch failed"),
    "Admin signin is currently unavailable.",
  ],
] as const) {
  test(`${label} is reported as an error`, async (t) => {
    const toasts = mockToasts(t)
    mockSignin(t, reply)
    const { form, email } = renderForm(t)

    fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
    fireEvent.change(await usePassword(), {
      target: { value: "Str0ng!Password" },
    })
    fireEvent.submit(form)

    await waitFor(() => assert.equal(toasts.error.mock.callCount(), 1))
    assert.deepEqual(toasts.error.mock.calls[0]?.arguments, [message])
    assert.equal(toasts.success.mock.callCount(), 0)
  })
}

test("the secondary action reveals and hides the password method", async (t) => {
  t.after(cleanup)
  const reportError = t.mock.method(toast, "error", () => "signin-unavailable")
  render(<SigninPage />)

  fireEvent.click(
    screen.getByRole("button", { name: "Use password + authenticator code" })
  )
  assert.ok(await screen.findByLabelText("Password"))
  assert.equal(screen.queryByLabelText("Authenticator code"), null)
  assert.equal(reportError.mock.callCount(), 0)

  fireEvent.click(screen.getByRole("button", { name: "Use passkey instead" }))
  assert.ok(
    await screen.findByRole("button", { name: "Continue with passkey" })
  )
  assert.equal(screen.queryByLabelText("Password"), null)
})

const inviteToken = "T".repeat(43)
const inviteDetails = {
  account: "new",
  email: "invitee@example.org",
  role: "Waitlist Admin",
  continuation: "I".repeat(43),
}
const inviteTotp = {
  step: "provision_totp",
  flow_id: "F".repeat(43),
  provisioning_uri: "otpauth://totp/WeFit?secret=JBSWY3DPEHPK3PXP",
}
const invitePasskey = {
  step: "create_passkey",
  flow_id: inviteTotp.flow_id,
  public_key: {
    challenge: "YWJj",
    rp: { name: "WeFit" },
    user: { id: "YWJj", name: inviteDetails.email, displayName: "Invitee" },
    pubKeyCredParams: [{ type: "public-key", alg: -7 }],
  },
}
const newPassword = "TestPassword1!"

function invitePage(
  t: TestContext,
  respond: (
    action: string,
    body: Record<string, unknown>
  ) => Response | Promise<Response>,
  token = inviteToken
) {
  replaceRoute.mock.resetCalls()
  window.history.replaceState(null, "", "/signin#token=" + token)
  t.after(() => window.history.replaceState(null, "", "/signin"))
  const bodies: Record<string, unknown>[] = []
  t.mock.method(
    globalThis,
    "fetch",
    async (path: string, options: RequestInit) => {
      assert.equal(path, "/api/signin/invitation")
      const body = JSON.parse(String(options.body))
      bodies.push(body)
      return respond(body.action, body)
    }
  )
  renderSignin(t)
  return bodies
}

async function startAuthenticatorSetup() {
  fireEvent.click(
    await screen.findByRole("button", {
      name: "Use password and authenticator app",
    })
  )
  return screen.findByRole("form", { name: "Authenticator setup" })
}

async function fillAuthenticatorSetup() {
  const form = await startAuthenticatorSetup()
  fireEvent.change(screen.getByLabelText("New password"), {
    target: { value: newPassword },
  })
  fireEvent.change(screen.getByLabelText("Authenticator code"), {
    target: { value: "012345" },
  })
  return form
}

test("an invalid invitation is removed from the URL without calling Core", async (t) => {
  const bodies = invitePage(
    t,
    () => {
      throw new Error("Unexpected request")
    },
    "bad"
  )
  await screen.findByRole("heading", { name: "Invitation unavailable" })
  assert.equal(window.location.hash, "")
  assert.equal(bodies.length, 0)
  fireEvent.click(screen.getByRole("button", { name: "Go to signin" }))
  await screen.findByRole("heading", { name: "Sign in to WeFit Admin" })
})

test("a temporary invitation lookup failure can retry from memory", async (t) => {
  let attempts = 0
  invitePage(t, () =>
    ++attempts === 1
      ? new Response(null, { status: 503 })
      : Response.json(inviteDetails)
  )
  await notifications().findByText("Admin signin is currently unavailable.")
  fireEvent.click(
    await screen.findByRole("button", { name: "Retry invitation" })
  )
  await screen.findByRole("button", { name: "Set up a passkey" })
  assert.equal(attempts, 2)
})

test("leaving signin suppresses a late invitation error toast", async (t) => {
  const reportError = t.mock.method(toast, "error", () => "invitation-error")
  let finishLookup!: (response: Response) => void
  const lookup = new Promise<Response>((resolve) => {
    finishLookup = resolve
  })
  const requests = invitePage(t, () => lookup)
  await waitFor(() => assert.equal(requests.length, 1))
  cleanup()

  await act(async () => {
    finishLookup(new Response(null, { status: 503 }))
  })
  assert.equal(reportError.mock.callCount(), 0)
})

test("a cancelled invitation displays unavailable", async (t) => {
  invitePage(t, () => new Response(null, { status: 404 }))
  await screen.findByRole("heading", { name: "Invitation unavailable" })
})

test("a new invitee sets up an authenticator, signs in with a fresh code, then opens Overview", async (t) => {
  const replies = [
    inviteDetails,
    inviteTotp,
    { step: "sign_in" },
    { result: "code_required", flow_id: challenge.flow_id },
    { result: "authenticated" },
  ]
  const bodies = invitePage(t, () => Response.json(replies.shift()))
  const email = (await screen.findByLabelText("Work email")) as HTMLInputElement
  assert.equal(email.value, inviteDetails.email)
  assert.equal(email.readOnly, true)
  assert.ok(screen.getByText(inviteDetails.role))
  assert.deepEqual(bodies, [{ action: "validate", token: inviteToken }])

  const form = await startAuthenticatorSetup()
  assert.ok(screen.getByRole("img", { name: "Authenticator setup QR code" }))
  assert.ok(screen.getByText("JBSWY3DPEHPK3PXP"))
  const password = screen.getByLabelText("New password")
  const code = screen.getByLabelText("Authenticator code")
  fireEvent.click(screen.getByRole("button", { name: "Show password" }))
  assert.equal(password.getAttribute("type"), "text")
  fireEvent.click(screen.getByRole("button", { name: "Hide password" }))
  assert.equal(password.getAttribute("type"), "password")
  fireEvent.change(password, { target: { value: " BadPassword1!" } })
  fireEvent.submit(form)
  await screen.findByText(
    "Use printable characters with no leading or trailing space."
  )
  fireEvent.change(password, { target: { value: "NoSymbols1" } })
  fireEvent.submit(form)
  await screen.findByText(
    "Include an uppercase letter, a lowercase letter, a digit, and a symbol."
  )
  fireEvent.change(password, { target: { value: newPassword } })
  fireEvent.change(code, { target: { value: "012345" } })
  fireEvent.submit(form)

  const signin = await screen.findByRole("form", { name: "Admin signin" })
  const freshCode = screen.getByLabelText(
    "Authenticator code"
  ) as HTMLInputElement
  assert.equal(freshCode.value, "")
  assert.deepEqual(
    bodies.map((body) => body.action),
    ["validate", "enroll", "enroll_complete", "signin"]
  )
  assert.equal(replaceRoute.mock.callCount(), 0)
  fireEvent.change(freshCode, { target: { value: "065432" } })
  fireEvent.submit(signin)
  await waitFor(() =>
    assert.deepEqual(replaceRoute.mock.calls[0]?.arguments, ["/"])
  )
  assert.deepEqual(bodies.at(-1), {
    action: "signin_complete",
    token: inviteToken,
    continuation: inviteDetails.continuation,
    answer: { step: "totp", flow_id: challenge.flow_id, code: "065432" },
  })
})

function installInvitePasskey(t: TestContext, cancelled: boolean) {
  class TestCredential {
    constructor(private response: "enroll" | "signin") {}
    static parseCreationOptionsFromJSON(options: unknown) {
      assert.deepEqual(options, invitePasskey.public_key)
      return options
    }
    static parseRequestOptionsFromJSON(options: unknown) {
      assert.deepEqual(options, challenge.public_key)
      return options
    }
    toJSON() {
      return this.response === "signin"
        ? assertion
        : {
            ...assertion,
            response: { clientDataJSON: "YWJj", attestationObject: "YWJj" },
          }
    }
  }
  Object.defineProperty(globalThis, "PublicKeyCredential", {
    configurable: true,
    value: TestCredential,
  })
  Object.defineProperty(navigator, "credentials", {
    configurable: true,
    value: {
      async create() {
        return cancelled ? null : new TestCredential("enroll")
      },
      async get() {
        return new TestCredential("signin")
      },
    },
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, "PublicKeyCredential")
    Reflect.deleteProperty(navigator, "credentials")
  })
}

for (const [label, status] of [
  ["opens Overview", 200],
  ["handles role changes", 409],
  ["allows retry after slow signin", 503],
] as const) {
  test("new passkey setup " + label, async (t) => {
    installInvitePasskey(t, false)
    const replies = [
      Response.json(inviteDetails),
      Response.json(invitePasskey),
      Response.json({ step: "sign_in" }),
      Response.json(challenge),
      Response.json({ result: "authenticated" }, { status }),
    ]
    const bodies = invitePage(t, () => replies.shift()!)
    fireEvent.submit(
      (await screen.findByRole("button", { name: "Set up a passkey" })).closest(
        "form"
      )!
    )
    if (status === 200)
      await waitFor(() =>
        assert.deepEqual(replaceRoute.mock.calls[0]?.arguments, ["/"])
      )
    else if (status === 409) await screen.findByText("Invitation unavailable")
    else
      await notifications().findByText("Admin signin is currently unavailable.")
    assert.deepEqual(
      bodies.map((body) => body.action),
      ["validate", "enroll", "enroll_complete", "signin", "signin_complete"]
    )
    assert.equal(replaceRoute.mock.callCount(), status === 200 ? 1 : 0)
  })
}

for (const supported of [true, false]) {
  test(`a new invitee can choose the authenticator after passkey setup is interrupted (supported=${supported})`, async (t) => {
    if (supported) installInvitePasskey(t, true)
    const bodies = invitePage(t, (action) =>
      Response.json(action === "validate" ? inviteDetails : invitePasskey)
    )
    fireEvent.submit(
      (await screen.findByRole("button", { name: "Set up a passkey" })).closest(
        "form"
      )!
    )
    await notifications().findByText(
      "Passkey setup was cancelled or timed out. Try again or use an authenticator app."
    )
    assert.ok(
      screen.getByRole("button", { name: "Use password and authenticator app" })
    )
    assert.deepEqual(
      bodies.map((body) => body.action),
      ["validate", "enroll"]
    )
  })
}

for (const [rejectedAction, status, message] of [
  ["enroll", 404, "Invitation unavailable"],
  ["enroll_complete", 404, "Invitation unavailable"],
  [
    "enroll_complete",
    401,
    "We couldn’t verify your setup. Start again to get a fresh challenge.",
  ],
  ["signin", 503, "Admin signin is currently unavailable."],
  ["signin", 200, "Choose your enrolled signin method to finish setup."],
] as const) {
  test(`authenticator invitation handles ${rejectedAction} result ${status}`, async (t) => {
    invitePage(t, (action) => {
      if (action === rejectedAction)
        return new Response(JSON.stringify({ result: "setup_totp" }), {
          status,
        })
      if (action === "validate") return Response.json(inviteDetails)
      if (action === "enroll") return Response.json(inviteTotp)
      return Response.json({ step: "sign_in" })
    })
    if (rejectedAction === "enroll")
      fireEvent.click(
        await screen.findByRole("button", {
          name: "Use password and authenticator app",
        })
      )
    else fireEvent.submit(await fillAuthenticatorSetup())
    if (status === 404) await screen.findByRole("heading", { name: message })
    else await notifications().findByText(message)
    assert.equal(replaceRoute.mock.callCount(), 0)
  })
}

for (const status of [200, 409]) {
  test(`an existing account signs in with the invited address (status=${status})`, async (t) => {
    installAuthenticator(t, "assertion")
    const bodies = invitePage(t, (action) => {
      if (action === "validate")
        return Response.json({ ...inviteDetails, account: "existing" })
      if (action === "signin") return Response.json(challenge)
      return Response.json({ result: "authenticated" }, { status })
    })
    const form = await screen.findByRole("form", { name: "Admin signin" })
    const email = screen.getByLabelText("Work email") as HTMLInputElement
    assert.equal(email.value, inviteDetails.email)
    assert.equal(email.readOnly, true)
    assert.equal(screen.queryByText("Set up a passkey"), null)
    fireEvent.submit(form)
    if (status === 200)
      await waitFor(() =>
        assert.deepEqual(replaceRoute.mock.calls[0]?.arguments, ["/"])
      )
    else await screen.findByRole("heading", { name: "Invitation unavailable" })
    assert.deepEqual(bodies[1]?.signin, {
      email: inviteDetails.email,
      method: "passkey",
    })
  })
}
