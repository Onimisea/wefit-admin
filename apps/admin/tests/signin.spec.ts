import { expect, test } from "@playwright/test"

const totpChallenge = { result: "code_required", flow_id: "T".repeat(43) }

test("the signin page renders the reference content and keeps its assets public", async ({
  page,
  request,
}) => {
  const response = await page.goto("/signin")
  expect(response?.ok()).toBe(true)
  const heading = page.getByRole("heading", {
    level: 1,
    name: "Sign in to WeFit Admin",
  })
  await expect(heading).toBeVisible()
  await expect(heading).toHaveCSS("font-family", "Fraunces, Georgia, serif")
  const email = page.getByLabel("Work email")
  await expect(email).toBeVisible()
  await expect(email).toHaveCSS("font-family", "Andika, Arial, sans-serif")
  await expect(
    page.getByRole("button", { name: "Continue with passkey" })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Use password + authenticator code" })
  ).toBeVisible()
  await expect(
    page.getByText("Need help? Contact a super admin.")
  ).toBeVisible()

  for (const name of ["portrait", "glows", "wefit-logo"]) {
    const artwork = await request.get("/signin/" + name + ".webp", {
      maxRedirects: 0,
    })
    expect(artwork.ok()).toBe(true)
    expect(artwork.headers()["content-type"]).toContain("image/webp")
  }
})

test("signin shows field validation inline and service errors in the shared toast", async ({
  page,
}) => {
  await page.route("/api/signin", (route) =>
    route.fulfill({ status: 503, json: { error: "unavailable" } })
  )
  await page.goto("/signin")
  const passkey = page.getByRole("button", { name: "Continue with passkey" })
  await passkey.click()
  await expect(
    page.getByText("Enter a valid work email address.")
  ).toBeVisible()

  await page.getByLabel("Work email").fill("staff@example.org")
  await passkey.click()
  const message = "Admin signin is currently unavailable."
  const notifications = page.getByRole("region", { name: "Notifications" })
  const error = notifications.getByRole("alert").getByText(message)
  await expect(error).toBeVisible()
  await expect(error).toHaveCSS("font-family", "Andika, Arial, sans-serif")
  await expect(page.getByRole("form").getByText(message)).toHaveCount(0)
  await expect(page).toHaveURL(/\/signin$/)
})

test("the password option fits its text and switches methods without submitting", async ({
  page,
}) => {
  await page.goto("/signin")
  const email = page.getByLabel("Work email")
  const field = page
    .locator('[data-slot="field-content"]')
    .filter({ has: email })
  const passwordOption = page.getByRole("button", {
    name: "Use password + authenticator code",
  })

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(passwordOption).toHaveCSS("padding-left", "0px")
    const fieldBox = (await field.boundingBox())!
    const optionBox = (await passwordOption.boundingBox())!
    expect(optionBox.x).toBeCloseTo(fieldBox.x, 0)
    expect(optionBox.width).toBeLessThan(fieldBox.width)
  }

  await passwordOption.press("Enter")
  const passkeyOption = page.getByRole("button", {
    name: "Use passkey instead",
  })
  await expect(passkeyOption).toHaveAttribute("aria-expanded", "true")
  const password = page.getByLabel("Password", { exact: true })
  await expect(password).toHaveAttribute("type", "password")
  await password.fill(" Test credential ")
  await page.getByRole("button", { name: "Show password" }).press("Enter")
  await expect(password).toHaveAttribute("type", "text")
  await expect(password).toHaveValue(" Test credential ")
  await page.getByRole("button", { name: "Hide password" }).click()
  await expect(password).toHaveAttribute("type", "password")
  await expect(
    page.getByLabel("Authenticator code", { exact: true })
  ).toHaveCount(0)
  await expect(page.getByText("Enter a valid work email address.")).toHaveCount(
    0
  )
  await expect(
    page.getByRole("button", { name: "Continue with passkey" })
  ).toHaveCount(0)

  await email.fill("staff@example.org")
  await passkeyOption.click()
  await expect(passwordOption).toHaveAttribute("aria-expanded", "false")
  await expect(page.getByLabel("Password", { exact: true })).toBeHidden()
  await expect(
    page.getByRole("button", { name: "Continue with passkey" })
  ).toBeVisible()
  await expect(email).toHaveValue("staff@example.org")
})

test("the signin page fits the shared WeFit breakpoints", async ({ page }) => {
  await page.goto("/signin")
  await page.evaluate(() => document.fonts.ready)
  const logo = page.getByRole("img", { name: "WeFit" })
  const heading = page.getByRole("heading", { level: 1 })
  const form = page.getByRole("form", { name: "Admin signin" })
  const portrait = page.locator('img[src="/signin/portrait.webp"]')
  const method = page.getByRole("button", { name: /Use (password|passkey)/ })
  const help = page.getByText("Need help? Contact a super admin.")

  for (const breakpoint of [
    320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 960, 1024, 1280, 1366,
    1440,
  ]) {
    for (const width of [breakpoint - 1, breakpoint, breakpoint + 1]) {
      await page.setViewportSize({ width, height: 900 })
      for (const passwordMode of [false, true]) {
        if (passwordMode) await method.click()
        const visibleControls = form.locator("input:visible, button:visible")
        const boxes = await visibleControls.evaluateAll((controls) =>
          controls.map((control) => {
            const { left, right, height } = control.getBoundingClientRect()
            return { left, right, height }
          })
        )
        // Password mode adds the password field and its visibility control.
        expect(boxes).toHaveLength(passwordMode ? 5 : 3)
        for (const box of boxes) {
          expect(box.left, String(width)).toBeGreaterThanOrEqual(0)
          expect(box.right, String(width)).toBeLessThanOrEqual(width)
          expect(box.height).toBeGreaterThanOrEqual(44)
        }
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth)
        ).toBe(width)
      }
      await method.click()

      const logoBox = (await logo.boundingBox())!
      const headingBox = (await heading.boundingBox())!
      const formBox = (await form.boundingBox())!
      const portraitBox = (await portrait.boundingBox())!
      expect(logoBox.x).toBeCloseTo(headingBox.x, 0)
      expect(logoBox.y + logoBox.height).toBeLessThan(headingBox.y)
      expect(portraitBox.x).toBeGreaterThanOrEqual(0)
      expect(portraitBox.x + portraitBox.width).toBeLessThanOrEqual(width)
      if (width <= 960) {
        expect(
          Math.abs(formBox.x + formBox.width / 2 - width / 2)
        ).toBeLessThanOrEqual(1)
        expect(portraitBox.y).toBeGreaterThan(formBox.y + formBox.height)
      } else {
        expect(portraitBox.x).toBeGreaterThan(formBox.x + formBox.width)
      }
      await expect(help).toBeVisible()
    }
  }
})

test("the email field grows with the stacked and side-by-side layouts", async ({
  page,
}) => {
  await page.goto("/signin")
  await page.evaluate(() => document.fonts.ready)
  const email = page.getByLabel("Work email")
  const portrait = page.locator('img[src="/signin/portrait.webp"]')

  for (const widths of [
    [768, 834, 960],
    [961, 1024, 1280],
  ]) {
    let previousEmailWidth = 0
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 })
      const emailBox = (await email.boundingBox())!
      const portraitBox = (await portrait.boundingBox())!
      expect(emailBox.width, String(width)).toBeGreaterThan(previousEmailWidth)
      if (width <= 960) {
        expect(portraitBox.y).toBeGreaterThan(emailBox.y + emailBox.height)
      } else {
        expect(portraitBox.x).toBeGreaterThan(emailBox.x + emailBox.width)
      }
      previousEmailWidth = emailBox.width
    }
  }
})

test("the email group is half width from 440px to 960px and its label stays left-aligned", async ({
  page,
}) => {
  await page.goto("/signin")
  const passkey = page.getByRole("button", { name: "Continue with passkey" })
  const group = page
    .locator('[data-slot="field-content"]')
    .filter({ has: passkey })
  const label = page.getByText("Work email", { exact: true })

  for (const width of [439, 440, 441, 768, 834, 959, 960, 961, 1280]) {
    await page.setViewportSize({ width, height: 900 })
    const groupBox = (await group.boundingBox())!
    expect((await label.boundingBox())!.x, String(width)).toBeCloseTo(
      groupBox.x,
      0
    )
    if (width >= 440 && width <= 960) {
      expect(groupBox.width, String(width)).toBeCloseTo(width / 2, 0)
    }
  }

  await page.setViewportSize({ width: 439, height: 844 })
  expect((await group.boundingBox())!.width).toBeCloseTo(
    (await page.getByRole("form", { name: "Admin signin" }).boundingBox())!
      .width,
    0
  )

  await page.setViewportSize({ width: 440, height: 844 })
  const emailBox = (await page.getByLabel("Work email").boundingBox())!
  const passkeyBox = (await passkey.boundingBox())!
  expect(passkeyBox.y).toBeGreaterThanOrEqual(emailBox.y + emailBox.height)
  expect(passkeyBox.width).toBeCloseTo(emailBox.width, 0)
})

test("the compact tablet layout keeps the portrait and controls in one screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 768, height: 900 })
  await page.goto("/signin")
  await page.evaluate(() => document.fonts.ready)

  await expect(page.locator('img[src="/signin/portrait.webp"]')).toBeInViewport(
    {
      ratio: 1,
    }
  )
})

test("password controls remain reachable on a small landscape screen", async ({
  page,
}) => {
  await page.route("/api/signin", (route) =>
    route.fulfill({ json: totpChallenge })
  )
  await page.setViewportSize({ width: 568, height: 320 })
  await page.goto("/signin")
  await page.getByLabel("Work email").fill("staff@wefitwow.com")
  await page
    .getByRole("button", { name: "Use password + authenticator code" })
    .click()
  await page.getByLabel("Password", { exact: true }).fill("Str0ng!Password")
  const next = page.getByRole("button", { name: "Continue with password" })
  await next.focus()
  await expect(next).toBeInViewport()
  await next.click()

  const code = page.getByLabel("Authenticator code")
  await expect(code).toBeFocused()
  await code.fill("123456")
  await expect(code).toHaveValue("123456")
  const signIn = page.getByRole("button", { name: "Sign in" })
  await signIn.focus()
  await expect(signIn).toBeInViewport()
})

test("the password label is left-aligned and the method switch follows the submit button", async ({
  page,
}) => {
  await page.goto("/signin")
  await page
    .getByRole("button", { name: "Use password + authenticator code" })
    .click()
  const label = page.getByText("Password", { exact: true })
  const field = page
    .locator('[data-slot="field-content"]')
    .filter({ has: page.getByLabel("Password", { exact: true }) })
  const submit = page.getByRole("button", { name: "Continue with password" })
  const passkey = page.getByRole("button", { name: "Use passkey instead" })

  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(label).toHaveCSS("text-align", "left")
    expect((await label.boundingBox())!.x).toBeCloseTo(
      (await field.boundingBox())!.x,
      0
    )
    const submitBox = (await submit.boundingBox())!
    expect((await passkey.boundingBox())!.y).toBeGreaterThan(
      submitBox.y + submitBox.height
    )
  }
})

test("password and authenticator fields match the email field at each layout transition", async ({
  page,
}) => {
  await page.route("/api/signin", (route) =>
    route.fulfill({ json: totpChallenge })
  )
  await page.goto("/signin")
  await page.getByLabel("Work email").fill("staff@wefitwow.com")
  await page
    .getByRole("button", { name: "Use password + authenticator code" })
    .click()

  const fields = page.locator('[data-slot="field-content"]')
  const email = fields.filter({ has: page.getByLabel("Work email") })
  const password = page.getByLabel("Password", { exact: true })
  const continueWithPassword = page.getByRole("button", {
    name: "Continue with password",
  })

  async function expectMatchingWidths(
    field: typeof email,
    submit: typeof email
  ) {
    for (const width of [320, 439, 440, 441, 768, 834, 959, 960, 961, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      const emailBox = (await email.boundingBox())!
      for (const control of [field, submit]) {
        const box = (await control.boundingBox())!
        expect(box.x, String(width)).toBeCloseTo(emailBox.x, 0)
        expect(box.width, String(width)).toBeCloseTo(emailBox.width, 0)
      }
    }
  }

  await expectMatchingWidths(
    fields.filter({ has: password }),
    continueWithPassword
  )
  await password.fill("Str0ng!Password")
  await continueWithPassword.click()
  const code = page.getByLabel("Authenticator code")
  await expect(code).toBeVisible()
  await expectMatchingWidths(
    fields.filter({ has: code }),
    page.getByRole("button", { name: "Sign in", exact: true })
  )
})

test("every field error is left-aligned with its field", async ({ page }) => {
  await page.route("/api/signin", (route) =>
    route.fulfill({ json: totpChallenge })
  )
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto("/signin")
  const email = page.getByLabel("Work email")

  async function expectLeftAligned(message: string, input: typeof email) {
    const error = page.getByText(message, { exact: true })
    await expect(error).toHaveCSS("text-align", "left")
    const field = page
      .locator('[data-slot="field-content"]')
      .filter({ has: input })
    expect((await error.boundingBox())!.x).toBeCloseTo(
      (await field.boundingBox())!.x,
      0
    )
  }

  await page.getByRole("button", { name: "Continue with passkey" }).click()
  await expectLeftAligned("Enter a valid work email address.", email)

  await email.fill("staff@wefitwow.com")
  await page
    .getByRole("button", { name: "Use password + authenticator code" })
    .click()
  const password = page.getByLabel("Password", { exact: true })
  await page.getByRole("button", { name: "Continue with password" }).click()
  await expectLeftAligned("Enter your password.", password)

  await password.fill("Str0ng!Password")
  await page.getByRole("button", { name: "Continue with password" }).click()
  const code = page.getByLabel("Authenticator code")
  await code.fill("12")
  await page.getByRole("button", { name: "Sign in" }).click()
  await expectLeftAligned(
    "Enter the 6-digit code from your authenticator app.",
    code
  )
})

test("the code step submits the accepted password’s challenge and handles a rejected code", async ({
  page,
}) => {
  const bodies: unknown[] = []
  let releaseVerification!: () => void
  const verification = new Promise<void>((resolve) => {
    releaseVerification = resolve
  })
  await page.route("/api/signin", (route) => {
    bodies.push(route.request().postDataJSON())
    return route.fulfill({ json: totpChallenge })
  })
  await page.route("/api/signin/complete", async (route) => {
    bodies.push(route.request().postDataJSON())
    await verification
    return route.fulfill({ status: 401, json: { error: "incorrect_code" } })
  })
  await page.goto("/signin")
  await page.getByLabel("Work email").fill("staff@wefitwow.com")
  await page
    .getByRole("button", { name: "Use password + authenticator code" })
    .click()
  await page.getByLabel("Password", { exact: true }).fill("Str0ng!Password")
  await page.getByRole("button", { name: "Continue with password" }).click()

  await expect(
    page.getByText(
      "Password accepted. Enter the 6-digit code from your authenticator app."
    )
  ).toBeVisible()
  await expect(page.getByLabel("Password", { exact: true })).toHaveCount(0)
  await page.getByLabel("Authenticator code").fill("012345")
  await page.getByRole("button", { name: "Sign in" }).click()
  const notifications = page.getByRole("region", { name: "Notifications" })
  const progress = "Verifying authenticator code…"
  const form = page.getByRole("form", { name: "Admin signin" })
  try {
    await expect(
      notifications.getByRole("status").getByText(progress)
    ).toBeVisible()
    await expect(form.getByText(progress)).toHaveCount(0)
  } finally {
    releaseVerification()
  }
  const error =
    "That authenticator code is incorrect or has expired. Enter your password to try again."
  await expect(notifications.getByRole("alert").getByText(error)).toBeVisible()
  await expect(notifications.getByText(progress)).toHaveCount(0)
  await expect(form.getByText(error)).toHaveCount(0)
  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("")
  expect(bodies).toEqual([
    {
      email: "staff@wefitwow.com",
      method: "password_totp",
      password: "Str0ng!Password",
    },
    { step: "totp", flow_id: totpChallenge.flow_id, code: "012345" },
  ])
})

test("signin uses the waitlist field and action styles", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/signin")

  const title = page.getByText("WeFit Admin", { exact: true })
  await expect(title).toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(title).toHaveCSS("background-image", "none")

  const email = page.getByLabel("Work email")
  const controls = page.locator('[data-slot="field-content"]').filter({
    has: email,
  })
  const primary = controls.getByRole("button", {
    name: "Continue with passkey",
  })
  const secondary = page.getByRole("button", {
    name: "Use password + authenticator code",
  })

  await expect(controls).toHaveCSS("flex-direction", "row")
  await expect(controls).toHaveCSS("border-color", "rgb(200, 242, 41)")
  await expect(email).toHaveCSS("border-top-width", "0px")
  await expect(primary).toHaveCSS("background-color", "rgb(200, 242, 41)")
  await expect(primary).toHaveCSS("background-image", "none")
  await expect(secondary).toHaveAttribute("data-variant", "ghost")
  await expect(secondary).toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(secondary).toHaveCSS("text-decoration-line", "none")

  await email.fill("staff@example.org")
  await expect(controls).toHaveCSS("border-color", "rgb(255, 107, 74)")
  await primary.hover()
  await expect(primary).toHaveCSS("background-color", "rgb(255, 107, 74)")
  await secondary.focus()
  await expect(secondary).toHaveCSS("color", "rgb(255, 107, 74)")

  await page.setViewportSize({ width: 390, height: 844 })
  await expect(controls).toHaveCSS("flex-direction", "column")
})

test("desktop keeps the form beside the portrait", async ({ page }) => {
  await page.setViewportSize({ width: 1586, height: 992 })
  await page.goto("/signin")

  const controls = await page
    .locator('[data-slot="field-content"]')
    .filter({ has: page.getByLabel("Work email") })
    .boundingBox()
  const portrait = await page
    .locator('img[src="/signin/portrait.webp"]')
    .boundingBox()
  expect(controls).not.toBeNull()
  expect(portrait).not.toBeNull()
  expect(controls!.x).toBeLessThan(240)
  expect(controls!.width).toBeGreaterThan(450)
  expect(controls!.x + controls!.width).toBeLessThan(portrait!.x)
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    992
  )
})

test("desktop vertically centers the heading, form, and help as a column", async ({
  page,
}) => {
  await page.goto("/signin")
  await page.evaluate(() => document.fonts.ready)

  for (const height of [768, 992]) {
    await page.setViewportSize({ width: 1440, height })
    const heading = (await page
      .getByRole("heading", { level: 1 })
      .boundingBox())!
    const help = (await page
      .getByText("Need help? Contact a super admin.")
      .boundingBox())!
    const logo = (await page.getByRole("img", { name: "WeFit" }).boundingBox())!
    expect(
      Math.abs((heading.y + help.y + help.height) / 2 - height / 2)
    ).toBeLessThanOrEqual(2)
    expect(heading.y).toBeGreaterThan(logo.y + logo.height)
  }
})

test("the full portrait fits narrow desktop and short laptop viewports", async ({
  page,
}) => {
  await page.goto("/signin")
  const portrait = page.locator('img[src="/signin/portrait.webp"]')
  await expect(portrait).toHaveJSProperty("complete", true)

  for (const [width, height] of [
    [1024, 600],
    [1280, 720],
    [1366, 768],
    [1399, 900],
    [1400, 900],
  ] as const) {
    await page.setViewportSize({ width, height })
    const image = await portrait.evaluate((element: HTMLImageElement) => {
      const { width, height, left, right, bottom } =
        element.getBoundingClientRect()
      return {
        ratio: width / height,
        naturalRatio: element.naturalWidth / element.naturalHeight,
        left,
        right,
        bottom,
        pageHeight: document.documentElement.scrollHeight,
      }
    })

    expect(image.ratio, String(width)).toBeCloseTo(image.naturalRatio, 2)
    expect(image.left).toBeGreaterThanOrEqual(0)
    expect(image.right).toBeLessThanOrEqual(width)
    expect(image.bottom).toBeCloseTo(image.pageHeight, 0)
  }
})
