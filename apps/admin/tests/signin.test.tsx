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

const { cleanup, fireEvent, render, screen, waitFor } =
  await import("@testing-library/react")
const { toast } = await import("react-toastify")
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

function renderForm(t: TestContext) {
  t.after(cleanup)
  render(<SigninPage />)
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
  const fetch = mockSignin(t, Response.json({ result: "code_required" }))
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
    const fetch = mockSignin(t, Response.json({ result: "code_required" }))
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
  const fetch = mockSignin(t, Response.json({ result: "code_required" }))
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

  await screen.findByText("Verifying passkey…")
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
      await screen.findByText(message)
      assert.equal(fetch.mock.callCount(), result ? 2 : 1)
      assert.equal(replaceRoute.mock.callCount(), 0)
      fireEvent.click(
        screen.getByRole("button", {
          name: "Use password + authenticator code",
        })
      )
      assert.ok(await screen.findByLabelText("Password"))
      assert.equal(screen.queryByText(message), null)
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

async function atCodeStep(t: TestContext) {
  const toasts = mockToasts(t)
  const fetch = mockSignin(t, Response.json({ result: "code_required" }))
  const { form, email } = renderForm(t)
  fireEvent.change(email, { target: { value: "staff@wefitwow.com" } })
  fireEvent.change(await usePassword(), {
    target: { value: " Str0ng!Password " },
  })
  fireEvent.submit(form)
  const code = await screen.findByLabelText("Authenticator code")
  return { toasts, fetch, form, email, code }
}

test("the password step shows only the password until the API confirms an authenticator", async (t) => {
  mockToasts(t)
  renderForm(t)

  await usePassword()

  assert.equal(screen.queryByLabelText("Authenticator code"), null)
  assert.ok(screen.getByRole("button", { name: "Continue with password" }))
})

test("a correct password with an authenticator moves on to the code step", async (t) => {
  const { toasts, fetch } = await atCodeStep(t)

  assert.deepEqual(sentBody(fetch), {
    email: "staff@wefitwow.com",
    method: "password_totp",
    password: " Str0ng!Password ",
  })
  assert.deepEqual(toasts.success.mock.calls[0]?.arguments, [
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

test("the code step needs six digits and never sends the code", async (t) => {
  const { toasts, fetch, form, code } = await atCodeStep(t)

  fireEvent.change(code, { target: { value: "12a45" } })
  fireEvent.submit(form)
  await screen.findByText("Enter the 6-digit code from your authenticator app.")
  assert.equal(code.getAttribute("aria-invalid"), "true")
  assert.equal(toasts.warning.mock.callCount(), 0)

  fireEvent.change(code, { target: { value: "123456" } })
  fireEvent.submit(form)
  await waitFor(() => assert.equal(toasts.warning.mock.callCount(), 1))
  assert.deepEqual(toasts.warning.mock.calls[0]?.arguments, [
    "Finishing sign-in with your authenticator code isn’t available in the dashboard yet.",
  ])
  assert.equal(fetch.mock.callCount(), 1)
})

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
  const fetch = mockSignin(t, Response.json({ result: "code_required" }))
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
