import { expect, test } from "@playwright/test"

const links = [
  { label: "The Problem", hash: "#why-wefit" },
  { label: "The Chain Reaction", hash: "#chain-reaction" },
  { label: "The Shift", hash: "#the-shift" },
  { label: "How It Works", hash: "#how-it-works" },
  { label: "Why Choose WeFit", hash: "#why-people-choose-wefit" },
  { label: "FAQs", hash: "#faqs" },
]

test("the homepage has the updated browser title", async ({ page }) => {
  await page.goto("/")
  await expect(page).toHaveTitle(
    "WeFit | A whole-person platform for your health, your growth and your life"
  )
})

test("the homepage serves document security headers", async ({ request }) => {
  const response = await request.get("/")
  expect(response.ok()).toBe(true)
  expect(response.headers()).toMatchObject({
    "content-security-policy":
      "base-uri 'self'; object-src 'none'; frame-ancestors 'self'",
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
  })
})

test("the header lists the sections in order and each link scrolls to its destination", async ({
  page,
}) => {
  await page.goto("/")
  const navigation = page.getByRole("navigation", { name: "Main navigation" })
  await expect(navigation.getByRole("link")).toHaveText(
    links.map(({ label }) => label)
  )

  for (const { label, hash } of links) {
    const link = navigation.getByRole("link", { name: label, exact: true })
    await expect(link).toHaveAttribute("href", hash)
    await expect(page.locator(hash)).toHaveCount(1)
    await link.click()
    await expect(page).toHaveURL(new RegExp(`${hash}$`))
    await expect(page.locator(hash)).toBeFocused()
    await expect(page.locator(hash)).toBeInViewport()
  }

  const question = page.getByRole("button", { name: "What is WeFit Prevent?" })
  await question.press("Enter")
  await expect(question).toHaveAttribute("aria-expanded", "true")
  await expect(
    page
      .locator("#faqs")
      .getByText("WeFit Prevent is the first product from WeFit", {
        exact: false,
      })
  ).toBeVisible()
  await question.press("Enter")
  await expect(question).toHaveAttribute("aria-expanded", "false")
  await expect(
    page.getByRole("button", {
      name: "Where will WeFit Prevent be available first?",
    })
  ).toBeVisible()
  await expect(
    page.getByRole("button", { name: "Will it fit my real life and budget?" })
  ).toBeVisible()
})

test("only the current section link changes color, including after browser history changes", async ({
  page,
}) => {
  await page.goto("/#how-it-works")
  const header = page.getByRole("banner")
  const nav = header.getByRole("navigation", { name: "Main navigation" })
  const current = nav.locator('a[aria-current="location"]')
  const lime = "rgb(200, 242, 41)"
  await expect(current).toHaveText("How It Works")
  await expect(current).toHaveCSS("color", lime)
  await expect(current).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await expect(current).toHaveCSS("font-weight", "400")
  await expect(current).toHaveCSS("text-decoration-line", "none")
  await expect(nav.getByRole("link", { name: "The Problem" })).toHaveCSS(
    "color",
    "rgb(255, 255, 255)"
  )

  await nav.getByRole("link", { name: "Why Choose WeFit" }).click()
  await page.mouse.move(0, 0)
  await expect(current).toHaveText("Why Choose WeFit")
  await expect(current).toHaveCSS("color", lime)
  await page.goBack()
  await expect(current).toHaveText("How It Works")
  await page.goForward()
  await expect(current).toHaveText("Why Choose WeFit")

  await header.getByRole("link", { name: "WeFit Landing Page" }).click()
  await expect(current).toHaveCount(0)
})

test("the mobile sidebar shows the same current section after reopening", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/#why-people-choose-wefit")
  const toggle = page.getByRole("button", { name: "Menu", exact: true })
  const sheet = page.getByRole("dialog", { name: "Menu", exact: true })
  const current = sheet.locator('a[aria-current="location"]')

  await toggle.click()
  await expect(current).toHaveText("Why Choose WeFit")
  await expect(current).toHaveCSS("color", "rgb(200, 242, 41)")
  await sheet.getByRole("link", { name: "The Shift" }).click()
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL(/#the-shift$/)
  await toggle.click()
  await expect(current).toHaveText("The Shift")
  await expect(current).toHaveCSS("font-weight", "400")
  await expect(current).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`section navigation respects the ${reducedMotion} motion setting`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto("/")
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole("button", { name: "Menu", exact: true }).click()
    const section = page.getByRole("region", { name: "The Shift" })
    const link = page.getByRole("link", { name: "The Shift" })
    const positions = await link.evaluate(async (anchor) => {
      const link = anchor as HTMLAnchorElement
      const positions = new Set<number>()
      const trackScroll = () => positions.add(window.scrollY)
      window.addEventListener("scroll", trackScroll)
      try {
        link.click()
        const end = performance.now() + 700
        while (performance.now() < end) {
          await new Promise(requestAnimationFrame)
        }
        return [...positions].filter((position) => position > 0)
      } finally {
        window.removeEventListener("scroll", trackScroll)
      }
    })

    await expect(page).toHaveURL(/#the-shift$/)
    await expect(section).toBeInViewport()
    if (reducedMotion === "reduce") {
      expect(positions).toHaveLength(1)
    } else {
      expect(positions.length).toBeGreaterThan(3)
      await expect(section).toBeFocused()
      await page.goBack()
      await expect(page).toHaveURL("/")
      await page.goForward()
      await expect(page).toHaveURL(/#the-shift$/)
      await expect(section).toBeInViewport()
    }
  })
}

test("all early-access CTAs turn coral with white text on hover and focus", async ({
  page,
}) => {
  await page.goto("/")
  const joinLinks = page.getByRole("link", {
    name: "Join WeFit Early Access",
    exact: true,
  })
  await expect(joinLinks).toHaveCount(2)

  for (const cta of [
    page.getByRole("link", { name: "Early Access", exact: true }),
    ...(await joinLinks.all()),
  ]) {
    const bounds = await cta.boundingBox()
    expect(bounds?.height).toBeGreaterThanOrEqual(48)
    await expect(cta).toHaveCSS("background-color", "rgb(200, 242, 41)")
    await expect(cta).toHaveCSS("color", "rgb(13, 22, 19)")
    await cta.hover()
    await expect(cta).toHaveCSS("background-color", "rgb(255, 107, 74)")
    await expect(cta).toHaveCSS("color", "rgb(255, 255, 255)")
    await page.mouse.move(0, 0)
    await cta.focus()
    await expect(cta).toHaveCSS("background-color", "rgb(255, 107, 74)")
    await expect(cta).toHaveCSS("color", "rgb(255, 255, 255)")
  }
})

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`link and CTA feedback respects the ${reducedMotion} motion setting`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.goto("/")
    const controls = [
      {
        link: page.getByRole("link", { name: "WeFit Landing Page" }),
        property: "opacity",
        target: "0.9",
      },
      {
        link: page.getByRole("link", { name: "The Problem" }),
        property: "color",
        target: "rgb(200, 242, 41)",
      },
      {
        link: page.getByRole("link", { name: "Early Access", exact: true }),
        property: "background-color",
        target: "rgb(255, 107, 74)",
      },
      ...(
        await page
          .getByRole("link", { name: "Join WeFit Early Access", exact: true })
          .all()
      ).map((link) => ({
        link,
        property: "background-color",
        target: "rgb(255, 107, 74)",
      })),
    ]

    for (const { link, property, target } of controls) {
      const { start, samples } = await link.evaluate(async (node, property) => {
        const control = node as HTMLElement
        const readStyle = () =>
          getComputedStyle(node).getPropertyValue(property)
        const start = readStyle()
        const samples = []
        const startedAt = performance.now()
        control.focus()
        while (performance.now() - startedAt < 380) {
          await new Promise(requestAnimationFrame)
          samples.push({
            elapsed: performance.now() - startedAt,
            style: readStyle(),
          })
        }
        return { start, samples }
      }, property)
      await expect(link).toHaveCSS(property, target)
      const intermediateStyles = samples.filter(
        ({ style }) => style !== start && style !== target
      )
      expect(intermediateStyles.length > 0).toBe(
        reducedMotion === "no-preference"
      )
      if (reducedMotion === "no-preference") {
        expect(intermediateStyles.some(({ elapsed }) => elapsed >= 150)).toBe(
          true
        )
      }
    }
  })
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`the mobile sidebar is full-height, tinted and respects ${reducedMotion} motion`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion })
    await page.setViewportSize({ width: 390, height: 740 })
    await page.goto("/")
    const toggle = page.getByRole("button", { name: "Menu", exact: true })
    const sheet = page.getByRole("dialog", { name: "Menu", exact: true })

    const frames = await toggle.evaluate(async (button) => {
      const trigger = button as HTMLButtonElement
      const frames = []
      const end = performance.now() + 540
      trigger.focus()
      trigger.click()
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame)
        const dialog = document.querySelector('[role="dialog"]')
        const items = dialog?.querySelectorAll("nav li")
        if (dialog && items?.length) {
          frames.push({
            left: dialog.getBoundingClientRect().left,
            first: Number(getComputedStyle(items[0]!).opacity),
            last: Number(getComputedStyle(items[items.length - 1]!).opacity),
          })
        }
      }
      return frames
    })

    await expect(sheet).toBeVisible()
    const bounds = await sheet.boundingBox()
    expect(bounds?.y).toBe(0)
    expect(bounds?.height).toBe(740)
    expect(bounds?.width).toBe(156)
    expect((bounds?.x ?? 0) + (bounds?.width ?? 0)).toBeCloseTo(390, 0)
    const [tint, expectedTint] = await sheet.evaluate((dialog) => {
      const canvas = document.createElement("canvas")
      const paint = canvas.getContext("2d")!
      const sample = (color: string) => {
        paint.fillStyle = color
        paint.fillRect(0, 0, 1, 1)
        return Array.from(paint.getImageData(0, 0, 1, 1).data)
      }
      return [
        sample(getComputedStyle(dialog).backgroundColor),
        sample("color-mix(in srgb, #c8f229 20%, black)"),
      ] as const
    })
    for (const [index, channel] of expectedTint.entries()) {
      expect(Math.abs(tint[index]! - channel)).toBeLessThanOrEqual(1)
    }
    expect(frames.some(({ left }) => left > (bounds?.x ?? 0) + 12)).toBe(
      reducedMotion === "no-preference"
    )
    expect(frames.some(({ first, last }) => first - last > 0.2)).toBe(
      reducedMotion === "no-preference"
    )
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await expect(toggle).toBeFocused()
  })
}

test("the menu replaces the inline navigation and CTA through 1024px", async ({
  page,
}) => {
  await page.goto("/")
  const header = page.getByRole("banner")
  const toggle = header.getByRole("button", { name: "Menu", exact: true })
  const nav = header.getByRole("navigation", { name: "Main navigation" })
  const cta = header.getByRole("link", { name: "Early Access", exact: true })
  for (const width of [320, 768, 1023, 1024]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await expect(nav).toBeHidden()
    await expect(cta).toBeHidden()
  }

  await toggle.press("Enter")
  const sheet = page.getByRole("dialog", { name: "Menu", exact: true })
  const sheetNav = sheet.getByRole("navigation", { name: "Main navigation" })
  const sheetCTA = sheet.getByRole("link", {
    name: "Early Access",
    exact: true,
  })
  await expect(sheet).toHaveCSS("width", "192px")
  await expect(sheetNav.getByRole("link")).toHaveText(
    links.map(({ label }) => label)
  )
  await expect(sheetCTA).toBeVisible()
  await expect(sheet).toBeFocused()
  await sheetNav.getByRole("link", { name: "The Problem" }).press("Enter")
  await expect(sheet).toBeHidden()
  await expect(toggle).toHaveAttribute("aria-expanded", "false")
  await expect(page).toHaveURL(/#why-wefit$/)
  await expect(page.locator("#why-wefit")).toBeInViewport()

  await page.setViewportSize({ width: 320, height: 800 })
  await toggle.click()
  await expect(sheet).toHaveCSS("width", "128px")
  expect(
    await sheet.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)
  ).toBe(true)
  await sheetCTA.click()
  await expect(sheet).toBeHidden()
  await expect(page).toHaveURL("/waitlist")

  await page.goto("/")
  await page.setViewportSize({ width: 1025, height: 800 })
  await expect(toggle).toBeHidden()
  await expect(nav).toBeVisible()
  await expect(cta).toBeVisible()
})

test("the mobile menu toggle changes from lime to coral and shows a coral close icon", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await page.goto("/")
  const toggle = page.getByRole("button", { name: "Menu", exact: true })
  const icon = toggle.locator("svg:visible")
  const lime = "rgb(200, 242, 41)"
  const coral = "rgb(255, 107, 74)"

  await expect(icon).toHaveCSS("color", lime)
  await toggle.hover()
  await expect(icon).toHaveCSS("color", coral)
  await page.mouse.move(0, 0)
  await expect(icon).toHaveCSS("color", lime)

  const focusColors = await toggle.evaluate(async (node) => {
    const control = node as HTMLElement
    const colors = new Set<string>()
    const end = performance.now() + 350
    control.focus()
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame)
      colors.add(getComputedStyle(control).color)
    }
    return [...colors]
  })
  expect(focusColors.some((color) => color !== lime && color !== coral)).toBe(
    true
  )
  await expect(icon).toHaveCSS("color", coral)

  await toggle.press("Enter")
  const close = page.getByRole("button", { name: "Close menu" })
  const closeIcon = close.locator("svg")
  await expect(close).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await expect(closeIcon).toHaveClass(/lucide-x/)
  await expect(closeIcon).toHaveCSS("color", coral)
  await close.hover()
  await expect(closeIcon).toHaveCSS("color", coral)

  await close.press("Enter")
  await expect(toggle).toHaveAttribute("aria-expanded", "false")
  await expect(toggle).toHaveCSS("background-color", "rgba(0, 0, 0, 0)")
  await expect(icon).toHaveCSS("color", coral)
})

test("the logo, nav and CTA share the available space between them", async ({
  page,
}) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)
  const header = page.getByRole("banner")
  const logo = header.getByRole("link", { name: "WeFit Landing Page" })
  const nav = header.getByRole("navigation", { name: "Main navigation" })
  const cta = header.getByRole("link", { name: "Early Access", exact: true })

  for (const width of [1025, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    const [headerBox, logoBox, navBox, ctaBox] = await Promise.all([
      header.boundingBox(),
      logo.boundingBox(),
      nav.boundingBox(),
      cta.boundingBox(),
    ])
    if (!headerBox || !logoBox || !navBox || !ctaBox) {
      throw new Error("Expected the header and its three items to be visible")
    }
    const leftGap = navBox.x - (logoBox.x + logoBox.width)
    const rightGap = ctaBox.x - (navBox.x + navBox.width)
    expect(logoBox.x).toBeCloseTo(headerBox.x, 0)
    expect(ctaBox.x + ctaBox.width).toBeCloseTo(
      headerBox.x + headerBox.width,
      0
    )
    expect(leftGap).toBeGreaterThanOrEqual(16)
    expect(leftGap).toBeCloseTo(rightGap, 0)
    expect(navBox.y + navBox.height / 2).toBeCloseTo(
      logoBox.y + logoBox.height / 2,
      0
    )
    expect(ctaBox.y + ctaBox.height / 2).toBeCloseTo(
      logoBox.y + logoBox.height / 2,
      0
    )
  }

  await page.setViewportSize({ width: 320, height: 800 })
  await expect(logo.getByRole("img")).toHaveCSS("width", "150px")
  await expect(header.getByRole("button", { name: "Menu" })).toBeVisible()
})

test("header links stay in bounds and keep their responsive type and focus styles", async ({
  browserName,
  page,
}) => {
  const breakpoints = [
    320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
  ]
  const widths = breakpoints.flatMap((width) => [width - 1, width, width + 1])
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)
  const header = page.getByRole("banner")
  const navigation = header.getByRole("navigation", { name: "Main navigation" })
  const firstLink = navigation.getByRole("link", { name: "The Problem" })

  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 })
    await test.step(`${width}px viewport`, async () => {
      await expect(header).toHaveCSS("padding-top", "30px")
      await expect(header).toHaveCSS("padding-bottom", "30px")
      const toggle = header.getByRole("button", { name: "Menu", exact: true })
      if (width <= 1024) {
        await expect(toggle).toBeVisible()
        await expect(navigation).toBeHidden()
      } else {
        await expect(toggle).toBeHidden()
        await expect(navigation.getByRole("link")).toHaveCount(links.length)
        const rows = await navigation
          .getByRole("link")
          .evaluateAll(
            (links) =>
              new Set(links.map((link) => link.getBoundingClientRect().top))
                .size
          )
        expect(rows).toBe(1)
        await expect(firstLink).toHaveCSS(
          "font-size",
          width >= 1280 ? "14px" : "12px"
        )
      }

      const bounds = await header.evaluate((banner) => {
        const { left, right, width } = banner.getBoundingClientRect()
        return {
          width,
          overflow: Array.from(banner.querySelectorAll("a, button"))
            .filter((control) => control.getClientRects().length > 0)
            .some((control) => {
              const rect = control.getBoundingClientRect()
              return (
                rect.width === 0 ||
                rect.left < left - 1 ||
                rect.right > right + 1
              )
            }),
        }
      })
      expect(bounds.width).toBeCloseTo(Math.min(1440, width) * 0.8, 0)
      expect(bounds.overflow).toBe(false)
    })
  }

  await expect(firstLink).toHaveCSS("font-weight", "400")
  await firstLink.hover()
  await expect(firstLink).toHaveCSS("font-weight", "700")
  await expect(firstLink).toHaveCSS("color", "rgb(200, 242, 41)")
  await page.mouse.move(0, 0)
  await header.getByRole("link", { name: "WeFit Landing Page" }).focus()
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  await expect(firstLink).toBeFocused()
  await expect(firstLink).toHaveCSS("font-weight", "700")
  await expect(firstLink).toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(firstLink).toHaveCSS("outline-style", "solid")
})
