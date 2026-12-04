import { expect, test } from "@playwright/test"

const heading = "Know what your health needs next."

test("the hero, desktop header and mobile menu send visitors to the waitlist", async ({
  page,
}) => {
  await page.goto("/")
  for (const name of ["Early Access", "Join WeFit Early Access"]) {
    const cta = page.getByRole("link", { name, exact: true }).first()
    await expect(cta).toHaveAttribute("href", "/waitlist")
    await cta.click()
    await expect(page).toHaveURL("/waitlist")
    await expect(page.getByRole("heading", { name: heading })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL("/")
  }

  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole("button", { name: "Menu", exact: true }).click()
  const menu = page.getByRole("dialog", { name: "Menu", exact: true })
  await menu.getByRole("link", { name: "Early Access", exact: true }).click()
  await expect(page).toHaveURL("/waitlist")
  await expect(menu).toBeHidden()
})

test("the waitlist header contains just the WeFit logo linked to Home", async ({
  page,
}) => {
  await page.goto("/waitlist")
  const header = page.getByRole("banner")
  const logo = header.getByRole("link", { name: "WeFit homepage" })
  await expect(header).toHaveCount(1)
  await expect(header.locator(":scope > *")).toHaveCount(1)
  await expect(logo).toHaveAttribute("href", "/")
  await expect(
    logo.getByRole("img", { name: "WeFit", exact: true })
  ).toHaveAttribute("src", "/home/wefit-logo.webp")
  await logo.click()
  await expect(page).toHaveURL("/")
})

test("the waitlist keeps its sections and artwork in bounds", async ({
  page,
}) => {
  await page.goto("/waitlist")
  const title = page.getByRole("heading", { name: heading })
  await expect(title).toBeVisible()
  await expect(title.locator("br")).toHaveCount(0)
  for (const fragment of await title.locator("span").all()) {
    await expect(fragment).toHaveCSS("display", "inline")
  }
  await expect(
    page.getByRole("heading", {
      name: "WeFit Wellness Competition",
      exact: true,
    })
  ).toHaveCount(0)
  await expect(
    page.getByText("January challenge", { exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole("heading", { name: "FAQs", exact: true })
  ).toHaveCount(0)
  const photo = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const form = page.getByRole("form", { name: "Join the waitlist" })
  const email = form.getByRole("textbox", { name: "Email address" })
  const control = email.locator("..")
  const join = control.getByRole("button", {
    name: "Join Waitlist",
    exact: true,
  })
  const copy = title.locator("..")
  const heroParagraphs = copy.locator(":scope > h1 ~ p")
  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })
  const aboutTitle = about.getByRole("heading", { level: 2 })
  const portrait = about.getByRole("img")
  const principles = about.getByRole("heading", { name: "What to expect" })
  await expect(heroParagraphs).toHaveCount(2)
  await expect(photo).toBeVisible()
  await expect
    .poll(() =>
      photo.evaluate((image) => (image as HTMLImageElement).naturalWidth)
    )
    .toBeGreaterThan(0)

  const widths = [
    320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
  ]
  for (const width of widths.flatMap((width) => [
    width - 1,
    width,
    width + 1,
  ])) {
    await page.setViewportSize({ width, height: 800 })
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px`
    ).toBe(width)
    const [
      artworkBox,
      copyBox,
      controlBox,
      emailBox,
      joinBox,
      aboutTitleBox,
      portraitBox,
      principlesBox,
    ] = await Promise.all(
      [photo, copy, control, email, join, aboutTitle, portrait, principles].map(
        (element) => element.boundingBox()
      )
    )

    for (const box of [
      emailBox,
      joinBox,
      aboutTitleBox,
      portraitBox,
      principlesBox,
    ]) {
      expect(box!.x, `${width}px`).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width, `${width}px`).toBeLessThanOrEqual(width)
    }

    expect(emailBox!.height, `${width}px`).toBeGreaterThanOrEqual(47.999)
    expect(joinBox!.height, `${width}px`).toBeGreaterThanOrEqual(47.999)
    if (width < 440) {
      expect(joinBox!.y, `${width}px`).toBeGreaterThan(
        emailBox!.y + emailBox!.height
      )
      expect(joinBox!.width, `${width}px`).toBeCloseTo(emailBox!.width, 0)
    } else {
      expect(joinBox!.y, `${width}px`).toBeCloseTo(emailBox!.y, 0)
      expect(joinBox!.x, `${width}px`).toBeGreaterThan(
        emailBox!.x + emailBox!.width
      )
    }
    expect(joinBox!.x + joinBox!.width, `${width}px`).toBeLessThan(
      controlBox!.x + controlBox!.width
    )

    const benefitColumns = await benefits
      .getByRole("list")
      .evaluate(
        (list) => getComputedStyle(list).gridTemplateColumns.split(" ").length
      )
    expect(benefitColumns, `${width}px`).toBe(
      width < 768 ? 1 : width < 1024 ? 2 : 4
    )

    if (width < 834) {
      const emailLabel = (await form
        .getByText("Email address", { exact: true })
        .boundingBox())!
      expect(emailLabel.x + emailLabel.width / 2, `${width}px`).toBeCloseTo(
        width / 2,
        0
      )
      for (const text of [copy, aboutTitle, principles]) {
        await expect(text).toHaveCSS("text-align", "center")
      }
      const availableWidth = await copy.evaluate((element) => {
        const grid = element.parentElement!
        const style = getComputedStyle(grid)
        return (
          grid.getBoundingClientRect().width -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight)
        )
      })
      expect(copyBox!.width, `${width}px`).toBeCloseTo(availableWidth, 0)
      for (const paragraph of await heroParagraphs.all()) {
        expect(
          (await paragraph.boundingBox())!.width,
          `${width}px`
        ).toBeCloseTo(availableWidth, 0)
      }
      expect(copyBox!.x + copyBox!.width / 2, `${width}px`).toBeCloseTo(
        width / 2,
        0
      )
      expect(artworkBox!.x + artworkBox!.width / 2, `${width}px`).toBeCloseTo(
        width / 2,
        0
      )
      expect(artworkBox!.y, `${width}px`).toBeGreaterThan(
        copyBox!.y + copyBox!.height
      )
      expect(portraitBox!.y, `${width}px`).toBeGreaterThan(
        aboutTitleBox!.y + aboutTitleBox!.height
      )
      expect(principlesBox!.y, `${width}px`).toBeGreaterThan(
        portraitBox!.y + portraitBox!.height
      )
    } else {
      expect(artworkBox!.x, `${width}px`).toBeGreaterThan(
        copyBox!.x + copyBox!.width
      )
      expect(artworkBox!.y, `${width}px`).toBeGreaterThanOrEqual(copyBox!.y)
      expect(portraitBox!.x + portraitBox!.width, `${width}px`).toBeLessThan(
        aboutTitleBox!.x
      )
      expect(principlesBox!.x, `${width}px`).toBe(aboutTitleBox!.x)
      expect(principlesBox!.y, `${width}px`).toBeLessThan(
        portraitBox!.y + portraitBox!.height
      )
    }
  }
})

test("the waitlist uses the homepage page shell and section widths", async ({
  page,
}) => {
  await page.goto("/waitlist")

  const header = page.getByRole("banner")
  const logo = header.getByRole("link", { name: "WeFit homepage" })
  const main = page.getByRole("main")
  const sections = main.locator(":scope > section")
  await expect(main).toHaveCSS("display", "block")
  await expect(sections).toHaveCount(3)

  for (const width of [390, 1024, 1600]) {
    await page.setViewportSize({ width, height: 1000 })
    const pageWidth = Math.min(width, 1440)
    const mainBox = (await main.boundingBox())!
    expect(mainBox.width, `${width}px`).toBe(pageWidth)
    expect(mainBox.x, `${width}px`).toBe((width - pageWidth) / 2)
    const headerBox = (await header.boundingBox())!
    const logoBox = (await logo.boundingBox())!
    expect(logoBox.x + logoBox.width / 2, `${width}px`).toBeCloseTo(
      width / 2,
      0
    )
    expect(headerBox.width, `${width}px`).toBeCloseTo(pageWidth * 0.8, 0)
    expect(headerBox.x + headerBox.width / 2, `${width}px`).toBeCloseTo(
      width / 2,
      0
    )
    expect(headerBox.y + headerBox.height, `${width}px`).toBeLessThanOrEqual(
      mainBox.y
    )
    expect((await sections.first().boundingBox())!.width, `${width}px`).toBe(
      pageWidth
    )

    for (const section of [sections.nth(1), sections.nth(2)]) {
      const box = (await section.boundingBox())!
      expect(box.width, `${width}px`).toBeCloseTo(pageWidth * 0.8, 0)
      expect(box.x + box.width / 2, `${width}px`).toBeCloseTo(width / 2, 0)
    }
  }
})

test("the waitlist applies document security headers to the page", async ({
  request,
}) => {
  const response = await request.get("/waitlist")
  expect(response.ok()).toBe(true)
  const headers = response.headers()
  expect(headers).toMatchObject({
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
  })
  expect(headers["content-security-policy"]).toContain("base-uri 'self'")
  expect(headers["content-security-policy"]).toContain("object-src 'none'")
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'")
  expect(headers["content-security-policy"]).toContain("form-action 'none'")
  expect(headers["x-powered-by"]).toBeUndefined()
})

for (const [width, reducedMotion] of [
  [390, "reduce"],
  [1440, "no-preference"],
] as const) {
  test(`the waitlist submit button matches the homepage CTA at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion })
    await page.goto("/")
    const cta = page
      .getByRole("link", { name: "Join WeFit Early Access" })
      .first()
    const expected = await cta.evaluate((link) => {
      const { fontSize, fontWeight, borderRadius, minHeight } =
        getComputedStyle(link)
      return { fontSize, fontWeight, borderRadius, minHeight }
    })

    await page.goto("/waitlist")
    const button = page.getByRole("button", {
      name: "Join Waitlist",
      exact: true,
    })
    await expect(button).toHaveAttribute("type", "submit")
    await expect(button).toHaveCSS("font-size", expected.fontSize)
    await expect(button).toHaveCSS("font-weight", expected.fontWeight)
    await expect(button).toHaveCSS("border-radius", expected.borderRadius)
    await expect(button).toHaveCSS("min-height", expected.minHeight)
    await expect(button).toHaveCSS("background-color", "rgb(200, 242, 41)")
    await expect(button).toHaveCSS("color", "rgb(13, 22, 19)")
    await expect(button.locator("svg")).toHaveCount(0)

    await expect(async () => {
      await page.mouse.move(0, 0)
      await button.hover()
      await expect(button).toHaveCSS("background-color", "rgb(255, 107, 74)", {
        timeout: 1_000,
      })
    }).toPass({ timeout: 5_000 })
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)")
    await page.mouse.move(0, 0)
    await expect(button).toHaveCSS("background-color", "rgb(200, 242, 41)")

    const intermediateColors = await button.evaluate(async (element) => {
      const start = getComputedStyle(element).backgroundColor
      const target = "rgb(255, 107, 74)"
      const colors = []
      element.focus()
      const deadline = performance.now() + 380
      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame)
        const color = getComputedStyle(element).backgroundColor
        if (color !== start && color !== target) colors.push(color)
      }
      return colors
    })
    await expect(button).toBeFocused()
    await expect(button).toHaveCSS("background-color", "rgb(255, 107, 74)")
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)")
    expect(intermediateColors.length > 0).toBe(
      reducedMotion === "no-preference"
    )
  })
}

test("the waitlist email field contains its CTA and changes border when filled", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/waitlist")
  const form = page.getByRole("form", { name: "Join the waitlist" })
  const email = form.getByRole("textbox", { name: "Email address" })
  const control = email.locator("..")
  const join = control.getByRole("button", {
    name: "Join Waitlist",
    exact: true,
  })

  await expect(
    form.getByText("Email signup preview.", { exact: true })
  ).toHaveCount(0)
  await expect(join).toBeVisible()
  await expect(email).toHaveAttribute("placeholder", "you@example.com")
  await expect(control).toHaveCSS("border-width", "1px")
  await expect(control).toHaveCSS("border-top-color", "rgb(200, 242, 41)")
  await email.focus()
  await expect(email).toHaveCSS("outline-style", "none")
  await expect(email).toHaveCSS("box-shadow", "none")
  await email.fill("a")
  await expect(control).toHaveCSS("border-top-color", "rgb(255, 107, 74)")

  await page.keyboard.press("Tab")
  await expect(join).toBeFocused()
  await expect(join).toHaveCSS("outline-style", "none")
  await expect(join).toHaveCSS("box-shadow", "none")
  await expect(join).toHaveCSS("text-decoration-line", "none")
  await expect(join).toHaveCSS("background-color", "rgb(255, 107, 74)")
  await expect(control).toHaveCSS("border-top-color", "rgb(255, 107, 74)")

  await email.clear()
  await expect(control).toHaveCSS("border-top-color", "rgb(200, 242, 41)")
})

test("the verification controls stack only below 440px", async ({ page }) => {
  await page.setViewportSize({ width: 439, height: 800 })
  await page.route("**/api/waitlist/email", (route) =>
    route.fulfill({ status: 202, json: { challenge_id: "A".repeat(43) } })
  )
  await page.goto("/waitlist")
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("person@example.com")
  await page.getByRole("button", { name: "Join Waitlist", exact: true }).click()
  const form = page.getByRole("form", { name: "Verify your email" })
  const code = form.getByRole("textbox", { name: "Verification code" })
  const control = code.locator("..")
  const verify = control.getByRole("button", { name: "Verify", exact: true })
  const resend = form.getByRole("button", { name: "Resend code", exact: true })
  const changeEmail = form.getByRole("button", {
    name: "Change email",
    exact: true,
  })
  await expect(code).toBeFocused()
  const successToast = page
    .getByRole("region", { name: "Notifications" })
    .getByRole("status")
    .filter({ hasText: "Verification code requested." })
  await expect(successToast).toHaveCSS("background-color", "rgb(16, 59, 47)")
  await expect(successToast.locator("svg").first()).toHaveCSS(
    "fill",
    "rgb(200, 242, 41)"
  )
  await expect(control).toHaveCSS("border-width", "1px")
  await expect(control).toHaveCSS("border-top-color", "rgb(200, 242, 41)")
  await expect(code).toHaveCSS("border-width", "0px")
  await expect(code).toHaveCSS("box-shadow", "none")
  await code.fill("123456")
  await expect(control).toHaveCSS("border-top-color", "rgb(255, 107, 74)")
  await code.clear()
  await expect(control).toHaveCSS("border-top-color", "rgb(200, 242, 41)")

  for (const action of [resend, changeEmail]) {
    await action.hover()
    await expect(action).toHaveCSS("text-decoration-line", "none")
    await expect(action).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
    await expect(action).toHaveCSS("color", "rgb(255, 107, 74)")
  }

  for (const width of [
    320, 360, 375, 390, 393, 412, 439, 440, 441, 768, 800, 834, 1024, 1280,
    1366, 1440,
  ]) {
    await page.setViewportSize({ width, height: 800 })
    const codeBox = (await code.boundingBox())!
    const verifyBox = (await verify.boundingBox())!
    const controlBox = (await control.boundingBox())!
    const resendBox = (await resend.boundingBox())!
    const changeBox = (await changeEmail.boundingBox())!
    expect(changeBox.y, `${width}px`).toBeCloseTo(resendBox.y, 0)
    expect(changeBox.x, `${width}px`).toBeGreaterThan(
      resendBox.x + resendBox.width
    )
    expect(
      (resendBox.x + changeBox.x + changeBox.width) / 2,
      `${width}px`
    ).toBeCloseTo(controlBox.x + controlBox.width / 2, 0)
    expect(verifyBox.x + verifyBox.width, `${width}px`).toBeLessThan(
      controlBox.x + controlBox.width
    )

    if (width < 440) {
      expect(verifyBox.y, `${width}px`).toBeGreaterThanOrEqual(
        codeBox.y + codeBox.height
      )
      expect(verifyBox.width, `${width}px`).toBeCloseTo(codeBox.width, 0)
    } else {
      expect(verifyBox.y, `${width}px`).toBeCloseTo(codeBox.y, 0)
      expect(verifyBox.x, `${width}px`).toBeGreaterThanOrEqual(
        codeBox.x + codeBox.width
      )
    }

    expect(verifyBox.x + verifyBox.width, `${width}px`).toBeLessThanOrEqual(
      width
    )
  }
})

test("the details fields share the email field styling and the goal keeps a fixed size", async ({
  page,
}) => {
  await page.route("**/api/waitlist/email", (route) =>
    route.fulfill({ status: 202, json: { challenge_id: "A".repeat(43) } })
  )
  await page.route("**/api/waitlist/email/verify", (route) =>
    route.fulfill({ json: { email_verification_token: "B".repeat(43) } })
  )
  await page.goto("/waitlist")
  await page
    .getByRole("textbox", { name: "Email address" })
    .fill("person@example.com")
  await page.getByRole("button", { name: "Join Waitlist", exact: true }).click()
  const code = page.getByRole("textbox", { name: "Verification code" })
  await expect(code).toHaveAttribute("placeholder", "Enter code")
  await code.fill("123456")
  await page.getByRole("button", { name: "Verify", exact: true }).click()

  const goal = page.getByRole("textbox", { name: "Wellness goal" })
  for (const [field, placeholder, value] of [
    [
      page.getByRole("textbox", { name: "WhatsApp number" }),
      "+234 803 123 4567",
      "+2348031234567",
    ],
    [
      page.getByRole("textbox", { name: "Full name" }),
      "Ada Okafor",
      "Ada Okafor",
    ],
    [goal, "Walk for 30 minutes each day", "Walk for 30 minutes each day"],
  ] as const) {
    const border = field.locator("..")
    await expect(field).toHaveAttribute("placeholder", placeholder)
    await expect(field).toHaveCSS("border-width", "0px")
    await expect(border).toHaveCSS("border-width", "1px")
    await expect(border).toHaveCSS("border-top-color", "rgb(200, 242, 41)")
    await field.fill(value)
    await expect(border).toHaveCSS("border-top-color", "rgb(255, 107, 74)")
  }

  const complete = goal
    .locator("..")
    .getByRole("button", { name: "Complete", exact: true })
  for (const width of [320, 439, 440, 768, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const goalBox = (await goal.boundingBox())!
    const buttonBox = (await complete.boundingBox())!
    if (width < 440) {
      expect(buttonBox.y).toBeGreaterThan(goalBox.y)
      expect(buttonBox.width).toBeCloseTo(goalBox.width, 0)
    } else {
      expect(buttonBox.x).toBeGreaterThanOrEqual(goalBox.x + goalBox.width)
    }
  }

  await expect(goal).toHaveCSS("resize", "none")
  const initialHeight = (await goal.boundingBox())!.height
  await goal.fill("Walk each morning.\n".repeat(8))
  expect((await goal.boundingBox())!.height).toBe(initialHeight)
})

test("the form validates before confirming and stops on an upstream failure", async ({
  page,
}) => {
  await page.goto("/waitlist")
  const form = page.getByRole("form", { name: "Join the waitlist" })
  const email = form.getByRole("textbox", { name: "Email address" })
  const confirm = form.getByRole("button", {
    name: "Join Waitlist",
    exact: true,
  })
  const requests: unknown[] = []
  await page.route("**/api/waitlist/email", async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({
      status: 503,
      json: { error: "waitlist_unavailable" },
    })
  })

  await confirm.click()
  await expect(email).toBeFocused()
  await expect(email).toHaveAccessibleDescription("Enter your email address.")
  await email.fill("invalid")
  await confirm.focus()
  await expect(email).toHaveAccessibleDescription(
    "Enter a valid email address."
  )
  expect(requests).toEqual([])

  await email.fill("person+waitlist@example.com")
  await email.press("Enter")
  const message = "We couldn’t complete your request. Please try again."
  const notification = page
    .getByRole("region", { name: "Notifications" })
    .getByRole("alert")
    .filter({ hasText: message })
  await expect(notification).toHaveCSS("background-color", "rgb(153, 27, 27)")
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const toast = (await notification.boundingBox())!
    expect(toast.x + toast.width / 2, `${width}px`).toBeCloseTo(width / 2, 0)
  }
  await expect(form.getByText(message, { exact: true })).toHaveCount(0)
  expect(requests).toEqual([{ email: "person+waitlist@example.com" }])
  await expect(
    page.getByRole("form", { name: "Verify your email" })
  ).toHaveCount(0)
})

test("the public waitlist routes enforce the same-origin JSON boundary", async ({
  request,
  baseURL,
}) => {
  const origin = new URL(baseURL!).origin
  for (const path of [
    "/api/waitlist/email",
    "/api/waitlist/email/verify",
    "/api/waitlist",
  ]) {
    const forbidden = await request.post(path, { data: {} })
    expect(forbidden.status()).toBe(403)
    expect(forbidden.headers()["cache-control"]).toBe("no-store")
    expect(
      (await request.post(path, { data: {}, headers: { origin } })).status()
    ).toBe(422)
  }
})

test("the four glow illustrations stay paired with their benefits across layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1400 })
  await page.goto("/waitlist")

  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const items = benefits.getByRole("listitem")
  const artwork = [
    { title: "Understand your risks", image: "heart" },
    { title: "Take the right actions", image: "target" },
    { title: "Stay ahead", image: "ridge" },
    { title: "A healthier, brighter you", image: "sunrise" },
  ]
  await expect(items).toHaveCount(artwork.length)

  for (const [index, { title, image }] of artwork.entries()) {
    const item = items.nth(index)
    const illustration = item.locator("img")
    await expect(item.getByRole("heading", { name: title })).toBeVisible()
    await expect(illustration).toHaveAttribute(
      "src",
      `/waitlist/benefits-${image}.webp`
    )
    await expect(illustration).toHaveAttribute("alt", "")
    await illustration.scrollIntoViewIfNeeded()
    await expect
      .poll(() =>
        illustration.evaluate(
          (element) => (element as HTMLImageElement).naturalWidth
        )
      )
      .toBeGreaterThan(0)
  }

  for (const [width, columns] of [
    [320, 1],
    [390, 1],
    [767, 1],
    [768, 2],
    [1023, 2],
    [1024, 4],
    [1440, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 1400 })
    const boxes = await Promise.all(
      (await items.all()).map((item) => item.boundingBox())
    )
    expect(new Set(boxes.map((box) => box!.x)).size, `${width}px`).toBe(columns)

    for (const item of await items.all()) {
      const title = item.getByRole("heading")
      await expect(title).toHaveCSS("text-align", "center")
      await expect(item.locator("p")).toHaveCSS("text-align", "center")
      const [imageBox, titleBox] = await Promise.all([
        item.locator("img").boundingBox(),
        title.boundingBox(),
      ])
      if (columns === 1 || columns === 4) {
        expect(titleBox!.x + titleBox!.width / 2, `${width}px`).toBeCloseTo(
          imageBox!.x + imageBox!.width / 2,
          0
        )
        expect(
          imageBox!.y + imageBox!.height,
          `${width}px`
        ).toBeLessThanOrEqual(titleBox!.y)
      } else {
        expect(imageBox!.x + imageBox!.width, `${width}px`).toBeLessThanOrEqual(
          titleBox!.x
        )
      }
    }
  }
})

test("at 1024px the hero sits above Why WeFit and About", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")
  await page.evaluate(() => document.fonts.ready)

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const hero = page.getByRole("region", { name: heading, exact: true })
  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })

  const [phoneBox, heroBox, benefitBox, aboutBox] = await Promise.all(
    [phones, hero, benefits, about].map((locator) => locator.boundingBox())
  )
  expect(phoneBox?.width).toBeGreaterThan(500)
  expect(phoneBox?.x).toBeLessThan(520)
  expect(phoneBox!.y - heroBox!.y).toBeLessThan(48)
  expect(benefitBox?.y).toBeGreaterThanOrEqual(heroBox!.y + heroBox!.height)
  expect(aboutBox?.y).toBeGreaterThan(benefitBox!.y + benefitBox!.height)
})

test("the About section pairs the older couple with the platform and principles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1200 })
  await page.goto("/waitlist")

  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })
  const portrait = about.getByRole("img", {
    name: "An older couple smiling together by a window",
  })
  const principles = about.getByRole("heading", { name: "What to expect" })

  await expect(portrait).toHaveAttribute("src", "/waitlist/about-couple.webp")
  await portrait.scrollIntoViewIfNeeded()
  expect(
    await portrait.evaluate(
      (image) =>
        getComputedStyle(image.parentElement!, "::before").borderTopWidth
    )
  ).toBe("0px")
  await expect
    .poll(() =>
      portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth)
    )
    .toBeGreaterThan(0)
  await expect(principles).toBeInViewport()
  await expect(about.getByRole("heading", { level: 4 })).toHaveText([
    "Evidence-informed",
    "Personalised",
    "Ongoing support",
  ])
  for (const item of await about.getByRole("listitem").all()) {
    await expect(item).toHaveCSS("border-top-width", "0px")
    await expect(item).toHaveCSS("border-bottom-width", "0px")
  }
})

test("the hero preloads the transparent phone artwork", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  await expect(phones).toHaveAttribute("src", "/waitlist/hero-phones.webp")
  await expect(phones).toHaveAttribute("width", "544")
  await expect(phones).toHaveAttribute("height", "628")
  await expect(
    page.locator(
      'link[rel="preload"][as="image"][href="/waitlist/hero-phones.webp"]'
    )
  ).toHaveCount(1)
  const { width, height, alphaValues } = await phones.evaluate(
    async (image: HTMLImageElement) => {
      await image.decode()
      const width = image.naturalWidth
      const height = image.naturalHeight
      const canvas = new OffscreenCanvas(width, height)
      const context = canvas.getContext("2d")!
      context.drawImage(image, 0, 0)

      const points = [
        [0, 0],
        [width - 1, 0],
        [0, height - 1],
        [width - 1, height - 1],
        [250, 250],
        [440, 250],
      ] as const
      const alphaValues = points.map(
        ([x, y]) => context.getImageData(x, y, 1, 1).data[3]
      )
      return { width, height, alphaValues }
    }
  )
  expect({ width, height }).toEqual({ width: 544, height: 628 })
  expect(alphaValues.slice(0, 4)).toEqual([0, 0, 0, 0])
  for (const alpha of alphaValues.slice(4)) {
    expect(alpha).toBeGreaterThanOrEqual(250)
  }
})
