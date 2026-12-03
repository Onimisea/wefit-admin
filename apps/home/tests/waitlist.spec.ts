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
    await page.getByRole("link", { name: "WeFit home" }).click()
    await expect(page).toHaveURL("/")
  }

  await page.setViewportSize({ width: 390, height: 800 })
  await page.getByRole("button", { name: "Menu", exact: true }).click()
  const menu = page.getByRole("dialog", { name: "Menu", exact: true })
  await menu.getByRole("link", { name: "Early Access", exact: true }).click()
  await expect(page).toHaveURL("/waitlist")
  await expect(menu).toBeHidden()
})

test("the waitlist keeps its sections, artwork and email preview in bounds", async ({
  page,
}) => {
  await page.goto("/waitlist")
  await expect(page.getByRole("heading", { name: heading })).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "WeFit Wellness Competition" })
  ).toBeVisible()
  await expect(page.getByRole("heading", { name: "FAQs" })).toBeVisible()
  const photo = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const artwork = photo.locator("..")
  const copy = page.getByRole("heading", { name: heading }).locator("..")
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
    await expect(page.getByLabel("Email address")).toBeVisible()
    await expect(artwork).toHaveCSS("position", "relative")

    const artworkBox = (await artwork.boundingBox())!
    const copyBox = (await copy.boundingBox())!
    if (width < 1024) {
      expect(artworkBox.y, `${width}px`).toBeGreaterThan(
        copyBox.y + copyBox.height
      )
    } else {
      expect(artworkBox.x, `${width}px`).toBeGreaterThan(
        copyBox.x + copyBox.width
      )
      expect(artworkBox.y).toBeCloseTo(copyBox.y, 0)
    }
  }

  await page.getByRole("link", { name: "Join the waitlist" }).click()
  await expect(page).toHaveURL(/#join-waitlist$/)
  await expect(page.getByLabel("Email address")).toBeInViewport()
})

test("the page presents the single-field preview from the reference", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/waitlist")
  const preview = page.getByRole("region", {
    name: "Join the waitlist",
    exact: true,
  })
  await expect(preview.getByRole("textbox")).toHaveCount(1)
  const email = preview.getByLabel("Email address")
  const status = "Email submissions are unavailable in this preview."
  await expect(email).toBeDisabled()
  await expect(email).toHaveAccessibleDescription(status)
  await expect(preview.getByText(status)).toHaveCSS("opacity", "1")
  await expect(
    preview.getByRole("button", { name: "Join the waitlist", exact: true })
  ).toBeDisabled()
  await expect(preview.locator("form")).toHaveCount(0)
})

test("the email preview stacks below the app's 768px breakpoint", async ({
  page,
}) => {
  await page.goto("/waitlist")

  const preview = page.getByRole("region", { name: "Join the waitlist" })
  const email = preview.getByLabel("Email address")
  const button = preview.getByRole("button", { name: "Join the waitlist" })

  await page.setViewportSize({ width: 767, height: 900 })
  const stackedEmail = (await email.boundingBox())!
  const stackedButton = (await button.boundingBox())!
  expect(stackedButton.y).toBeGreaterThan(stackedEmail.y + stackedEmail.height)

  await page.setViewportSize({ width: 768, height: 900 })
  const inlineEmail = (await email.boundingBox())!
  const inlineButton = (await button.boundingBox())!
  expect(inlineButton.x).toBeGreaterThanOrEqual(
    inlineEmail.x + inlineEmail.width
  )
  expect(inlineButton.y).toBeCloseTo(inlineEmail.y, 0)
})

test("the waitlist navigation and FAQs work with the keyboard", async ({
  browserName,
  page,
}) => {
  await page.goto("/waitlist")
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab")
  const skip = page.getByRole("link", { name: "Skip to main content" })
  await expect(skip).toBeFocused()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/#main-content$/)
  await expect(page.getByRole("main")).toBeFocused()

  await page.getByRole("link", { name: "FAQs", exact: true }).press("Enter")
  await expect(page).toHaveURL(/#faqs$/)
  const question = page.getByRole("button", {
    name: "When will WeFit Prevent launch?",
  })
  await question.press("Enter")
  await expect(question).toHaveAttribute("aria-expanded", "true")
  await expect(
    page.getByText(
      "We’ll share launch and early access updates with people on the waitlist."
    )
  ).toBeVisible()
})

test("the desktop composition follows the 1024px mockup", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")
  await page.evaluate(() => document.fonts.ready)

  const wordmark = page.getByRole("banner").getByRole("img", { name: "WeFit" })
  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const email = page.getByRole("region", {
    name: "Join the waitlist",
    exact: true,
  })
  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const competition = page.getByRole("region", {
    name: "WeFit Wellness Competition",
  })
  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })

  await expect(wordmark).toBeVisible()
  const [phoneBox, emailBox, benefitBox, competitionBox, aboutBox] =
    await Promise.all(
      [phones.locator(".."), email, benefits, competition, about].map(
        (locator) => locator.boundingBox()
      )
    )
  expect(phoneBox?.width).toBeGreaterThan(500)
  expect(phoneBox?.x).toBeLessThan(520)
  expect(phoneBox?.y).toBeLessThan(105)
  expect(emailBox?.x).toBeGreaterThan(70)
  expect(emailBox?.y).toBeGreaterThan(520)
  expect(emailBox?.y).toBeLessThan(575)
  expect(benefitBox?.y).toBeGreaterThan(705)
  expect(benefitBox?.y).toBeLessThan(755)
  expect(competitionBox?.width).toBeGreaterThan(950)
  expect(competitionBox?.y).toBeGreaterThan(900)
  expect(competitionBox?.y).toBeLessThan(960)
  expect(competitionBox?.height).toBeLessThan(370)
  expect(aboutBox?.y).toBeGreaterThan(1295)
  expect(aboutBox?.y).toBeLessThan(1355)

  await page.setViewportSize({ width: 1440, height: 1000 })
  const [wideCard, trophy] = await Promise.all([
    competition.boundingBox(),
    competition.locator("img").locator("..").boundingBox(),
  ])
  expect(trophy?.y).toBeGreaterThanOrEqual(wideCard?.y ?? Infinity)
})

test("the phone and trophy use the original mockup artwork", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const trophy = page
    .getByRole("region", { name: "WeFit Wellness Competition" })
    .locator("img")
  for (const artwork of [phones, trophy]) {
    await expect(artwork.locator("..")).toHaveCSS("overflow", "hidden")
    await expect(artwork).toHaveAttribute(
      "src",
      "/waitlist/launch-artwork.webp"
    )
    await expect
      .poll(() =>
        artwork.evaluate((image: HTMLImageElement) => image.naturalWidth)
      )
      .toBe(1024)
  }
})
