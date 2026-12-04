import { expect, test } from "@playwright/test"

const title = "Bring Your Whole Life Together. Join WeFit Early Access."
const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
]
const viewportWidths = [
  ...breakpoints.flatMap((width) => [width - 1, width, width + 1]),
  1920,
]

test("the footer closes the home page with the early access call to action", async ({
  page,
}) => {
  await page.goto("/")

  const footer = page.getByRole("contentinfo")
  await expect(
    footer.getByRole("heading", { name: title, level: 2 })
  ).toBeVisible()
  await expect(page.locator("#top + footer")).toHaveCount(1)

  const link = footer.getByRole("link", { name: "Join WeFit Early Access" })
  await expect(link).toHaveAttribute("href", "/waitlist")
  await link.click()
  await expect(page).toHaveURL(/\/waitlist$/)
})

test("the footer stays centred without overflow at the Home breakpoints", async ({
  page,
}) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)

  const footer = page.getByRole("contentinfo")
  const heading = footer.getByRole("heading", { name: title })
  const callToAction = heading.locator("..")
  const link = footer.getByRole("link", { name: "Join WeFit Early Access" })
  const glow = footer.locator(
    'img[src="/home/wefit-footer-glows-original.png"]'
  )

  await expect(glow).toHaveAttribute("alt", "")
  await glow.scrollIntoViewIfNeeded({ timeout: 5000 })
  await expect(glow).toHaveJSProperty("naturalWidth", 1024)
  await expect(glow).toHaveJSProperty("naturalHeight", 272)
  await expect(glow).toHaveCSS("mask-image", "none")
  await expect(callToAction).toHaveCSS(
    "background-image",
    /rgb\(13, 22, 19\).*rgb\(11, 12, 14\)/
  )

  for (const width of viewportWidths) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 })
      await footer.scrollIntoViewIfNeeded()
      const [headingBox, linkBox, glowBox, callToActionBox] = await Promise.all(
        [
          heading.boundingBox(),
          link.boundingBox(),
          glow.boundingBox(),
          callToAction.boundingBox(),
        ]
      )
      if (!headingBox || !linkBox || !glowBox || !callToActionBox) {
        throw new Error("Expected the footer content to remain visible")
      }

      const centre = width / 2
      expect(headingBox.x + headingBox.width / 2).toBeCloseTo(centre, 0)
      expect(linkBox.x + linkBox.width / 2).toBeCloseTo(centre, 0)
      expect(linkBox.y).toBeGreaterThan(headingBox.y + headingBox.height)
      expect(linkBox.height).toBeGreaterThanOrEqual(44)
      expect(glowBox.x).toBe(0)
      expect(glowBox.width).toBe(width)
      expect(glowBox.height).toBeGreaterThanOrEqual(192)
      const topFadeSpace = glowBox.y - callToActionBox.y
      const bottomFadeSpace =
        callToActionBox.y + callToActionBox.height - glowBox.y - glowBox.height
      expect(topFadeSpace).toBeGreaterThanOrEqual(47.9)
      expect(bottomFadeSpace).toBeGreaterThanOrEqual(47.9)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    })
  }
})

test("the section before the footer lists why people choose WeFit and answers common questions", async ({
  page,
}) => {
  await page.goto("/")

  const section = page.getByRole("main").locator(":scope > :last-child")
  await expect(section.getByRole("separator")).toHaveCount(0)
  await expect(
    section.getByRole("heading", { name: "Why People Choose WeFit", level: 2 })
  ).toBeVisible()
  const reasons = section.getByRole("list", { name: "Why people choose WeFit" })
  await expect(reasons.getByRole("listitem")).toHaveText([
    "Sees the whole youHealth, growth and life, connected.",
    "Tells you what matters nowA few clear, high-impact actions.",
    "Fits your real lifePersonal, flexible and sustainable.",
    "Helps you stay aheadUnderstand health risks while you feel well.",
    "Explains health informationMake sense of test results in plain language.",
    "Helps you follow throughKeep track of checkups and follow-ups.",
  ])

  const faqs = section.getByRole("region", {
    name: "Frequently Asked Questions",
  })
  await expect(faqs).toHaveAttribute("id", "faqs")
  const questions = faqs.getByRole("button")
  await expect(questions).toHaveText([
    "What is WeFit Prevent?",
    "Can I use WeFit Prevent if I feel healthy?",
    "What will my first health assessment tell me?",
    "Do I need a smartwatch to get started?",
    "Can WeFit Prevent help me after treatment?",
    "Where will WeFit Prevent be available first?",
    "Is it another super-app that does everything badly?",
    "Will I feel guilty and abandon it?",
    "Is my most personal data safe?",
    "Will it fit my real life and budget?",
    "Is it replacing my doctor or promising me success?",
  ])

  const introduction = faqs.getByRole("button", {
    name: "What is WeFit Prevent?",
  })
  await introduction.click()
  await expect(
    faqs.getByText(/WeFit Prevent is the first product from WeFit/)
  ).toBeVisible()

  const privacy = faqs.getByRole("button", {
    name: "Is my most personal data safe?",
  })
  const icons = privacy.locator('[data-slot="accordion-trigger-icon"]')
  await expect(privacy).toHaveAttribute("aria-expanded", "false")
  await expect(icons.first()).toBeVisible()
  await expect(icons.last()).toBeHidden()
  await privacy.click()
  await expect(privacy).toHaveAttribute("aria-expanded", "true")
  await expect(introduction).toHaveAttribute("aria-expanded", "false")
  await expect(icons.first()).toBeHidden()
  await expect(icons.last()).toBeVisible()
  await page.mouse.move(0, 0)
  await expect(privacy).toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(icons.last()).toHaveCSS("color", "rgb(200, 242, 41)")
  const privacyAnswer = faqs.getByText(
    /never sells sensitive health data to advertisers/
  )
  await expect(privacyAnswer).toBeVisible()
  await expect(privacyAnswer).toHaveCSS("color", "rgb(200, 242, 41)")

  const budget = faqs.getByRole("button", {
    name: "Will it fit my real life and budget?",
  })
  await budget.focus()
  await page.keyboard.press("Enter")
  await expect(budget).toHaveAttribute("aria-expanded", "true")
  await expect(privacy).toHaveAttribute("aria-expanded", "false")
  await expect(privacyAnswer).toBeHidden()
  await expect(privacy).not.toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(icons.first()).not.toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(budget).toHaveCSS("color", "rgb(200, 242, 41)")
  await expect(faqs.locator('button[aria-expanded="true"]')).toHaveCount(1)

  await page.keyboard.press("Space")
  await expect(budget).toHaveAttribute("aria-expanded", "false")

  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "FAQs" })
    .click()
  await expect(page).toHaveURL(/#faqs$/)
  await expect(faqs).toBeInViewport()
})

test("the questions sit beside the reasons from 768px and below them on narrower screens", async ({
  page,
}) => {
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)

  const section = page.getByRole("main").locator(":scope > :last-child")
  const heading = section.getByRole("heading", {
    name: "Why People Choose WeFit",
  })
  const reasons = section.getByRole("list", { name: "Why people choose WeFit" })
  const faqs = section.getByRole("region", {
    name: "Frequently Asked Questions",
  })

  for (const width of viewportWidths) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 })
      const [headingBox, reasonsBox, faqsBox] = await Promise.all([
        heading.boundingBox(),
        reasons.boundingBox(),
        faqs.boundingBox(),
      ])
      if (!headingBox || !reasonsBox || !faqsBox) {
        throw new Error("Expected the reasons and questions to be visible")
      }

      if (width < 768) {
        expect(faqsBox.y).toBeGreaterThan(reasonsBox.y + reasonsBox.height)
        expect(reasonsBox.x + reasonsBox.width / 2).toBeCloseTo(
          headingBox.x + headingBox.width / 2,
          0
        )
      } else {
        expect(faqsBox.x).toBeGreaterThan(reasonsBox.x + reasonsBox.width)
        expect(faqsBox.y).toBeCloseTo(headingBox.y, 0)
        expect(reasonsBox.x + reasonsBox.width).toBeCloseTo(
          headingBox.x + headingBox.width,
          0
        )
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    })
  }
})

test("the Obsidian footer row stacks below 440px and aligns in three columns otherwise", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/")
  await page.evaluate(() => document.fonts.ready)

  const row = page.locator('[data-slot="home-footer-bottom"]')
  const logo = row.getByRole("img", { name: "WeFit" })
  const legal = row.getByRole("navigation", { name: "Legal" })
  const social = row.getByRole("navigation", { name: "Social media" })

  await expect(row).toHaveCSS("background-color", "rgb(11, 12, 14)")
  await expect(
    row.getByText("Health. Growth. Life.", { exact: true })
  ).toHaveCount(0)
  expect(
    await row.evaluate((element) => {
      const heading = document.getElementById("footer-title")
      return (
        heading !== null &&
        Boolean(
          heading.compareDocumentPosition(element) &
          Node.DOCUMENT_POSITION_FOLLOWING
        )
      )
    })
  ).toBe(true)

  for (const label of ["Privacy Policy", "Terms of Use"]) {
    const link = legal.getByRole("link", { name: label })
    await expect(link).toHaveCSS("cursor", "pointer")
    await expect(link).toHaveCSS("color", "rgb(245, 241, 232)")
    await expect(link).toHaveCSS("transition-duration", "0.24s")
    await link.hover()
    await expect(link).toHaveCSS("color", "rgb(200, 242, 41)")
    await expect(link).toHaveCSS("text-decoration-line", "none")
  }
  for (const label of ["Facebook", "Instagram", "TikTok"]) {
    const link = social.getByRole("link", { name: label })
    const circle = link.locator('[data-slot="footer-social-circle"]')
    await expect(link).toHaveCSS("cursor", "pointer")
    await expect(link.locator("svg")).toHaveCSS("color", "rgb(245, 241, 232)")
    expect(
      await circle.evaluate((element) =>
        parseFloat(getComputedStyle(element).borderTopLeftRadius)
      )
    ).toBeGreaterThanOrEqual(22)
    await expect(circle).toHaveCSS(
      "background-image",
      /rgb\(255, 107, 74\).*rgb\(200, 242, 41\)/
    )
    const box = await link.boundingBox()
    expect(box?.height).toBeGreaterThanOrEqual(44)
    expect(box?.width).toBeGreaterThanOrEqual(44)
  }

  for (const width of viewportWidths) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 })
      const [rowBox, logoBox, legalBox, socialBox] = await Promise.all([
        row.boundingBox(),
        logo.boundingBox(),
        legal.boundingBox(),
        social.boundingBox(),
      ])
      if (!rowBox || !logoBox || !legalBox || !socialBox) {
        throw new Error("Expected the footer row and each group to be visible")
      }

      expect(rowBox.width).toBe(width)
      if (width < 440 || width >= 768) {
        expect(legalBox.x + legalBox.width / 2).toBeCloseTo(width / 2, 0)
      }

      if (width < 440) {
        expect(logoBox.x + logoBox.width / 2).toBeCloseTo(width / 2, 0)
        expect(socialBox.x + socialBox.width / 2).toBeCloseTo(width / 2, 0)
        expect(legalBox.y).toBeGreaterThan(logoBox.y + logoBox.height)
        expect(socialBox.y).toBeGreaterThan(legalBox.y + legalBox.height)
      } else {
        expect(legalBox.x).toBeGreaterThan(logoBox.x + logoBox.width)
        expect(socialBox.x).toBeGreaterThan(legalBox.x + legalBox.width)
        expect(logoBox.x).toBeGreaterThanOrEqual(rowBox.x)
        expect(socialBox.x + socialBox.width).toBeLessThanOrEqual(
          rowBox.x + rowBox.width
        )
        expect(logoBox.y + logoBox.height / 2).toBeCloseTo(
          legalBox.y + legalBox.height / 2,
          0
        )
        expect(socialBox.y + socialBox.height / 2).toBeCloseTo(
          legalBox.y + legalBox.height / 2,
          0
        )
      }

      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    })
  }
})

for (const [label, destination] of [
  ["Facebook", "https://www.facebook.com/profile.php?id=61595509410261"],
  [
    "Instagram",
    "https://www.instagram.com/wefit.wow?cnvx=ZXNteHZxcGEwdzRi&utm_source=qr",
  ],
  ["TikTok", "https://www.tiktok.com/@wefit.wow?_r=1&_t=ZS-9BwLi4HptuZ"],
] as const) {
  test(`the ${label} icon opens WeFit's ${label} profile`, async ({ page }) => {
    await page.route(destination, (route) =>
      route.fulfill({ body: `${label} profile` })
    )
    await page.goto("/")

    const link = page
      .getByRole("navigation", { name: "Social media" })
      .getByRole("link", { name: label })
    await expect(link).toHaveAttribute("href", destination)
    await expect(link).toBeEnabled()
    await link.click()
    await expect(page).toHaveURL(destination)
  })
}

test("the social icon and border grow to 1.25 times their size on hover and keyboard focus", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.goto("/")

  const social = page.getByRole("navigation", { name: "Social media" })
  const link = social.getByRole("link", { name: "Facebook" })
  const circle = link.locator('[data-slot="footer-social-circle"]')
  const icon = link.locator("svg")
  await link.scrollIntoViewIfNeeded()
  const circleWidth = async () => (await circle.boundingBox())?.width ?? 0
  const iconWidth = async () => (await icon.boundingBox())?.width ?? 0
  const baseCircle = await circleWidth()
  const baseIcon = await iconWidth()
  expect(baseCircle).toBe(44)
  expect(baseIcon).toBeGreaterThan(0)

  await link.hover({ position: { x: 4, y: 22 } })
  await expect.poll(circleWidth).toBeCloseTo(baseCircle * 1.25, 1)
  await expect.poll(iconWidth).toBeCloseTo(baseIcon * 1.25, 1)
  expect((await link.boundingBox())?.width).toBe(baseCircle)

  await page.mouse.move(0, 0)
  await expect.poll(circleWidth).toBeCloseTo(baseCircle, 1)

  await page.keyboard.press("Tab")
  await link.focus()
  await expect(link).toBeFocused()
  await expect(circle).toHaveCSS("outline-style", "solid")
  await expect.poll(circleWidth).toBeCloseTo(baseCircle * 1.25, 1)
  await expect.poll(iconWidth).toBeCloseTo(baseIcon * 1.25, 1)
})
