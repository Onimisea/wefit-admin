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

test("the waitlist keeps its sections, artwork and email preview in bounds", async ({
  page,
}) => {
  await page.goto("/waitlist")
  await expect(page.getByRole("heading", { name: heading })).toBeVisible()
  await expect(page.getByRole("banner")).toHaveCount(0)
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

test("at 1024px the hero starts the page above Why WeFit and About", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")
  await page.evaluate(() => document.fonts.ready)

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  const email = page.getByRole("region", {
    name: "Join the waitlist",
    exact: true,
  })
  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })

  const [phoneBox, emailBox, benefitBox, aboutBox] = await Promise.all(
    [phones.locator(".."), email, benefits, about].map((locator) =>
      locator.boundingBox()
    )
  )
  expect(phoneBox?.width).toBeGreaterThan(500)
  expect(phoneBox?.x).toBeLessThan(520)
  expect(phoneBox?.y).toBeLessThan(48)
  expect(emailBox?.x).toBeGreaterThan(70)
  expect(emailBox?.y).toBeGreaterThan(phoneBox!.y)
  expect(benefitBox?.y).toBeGreaterThan(emailBox!.y + emailBox!.height)
  expect(aboutBox?.y).toBeGreaterThan(benefitBox!.y + benefitBox!.height)
})

test("the phones use the original mockup artwork", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  await expect(phones.locator("..")).toHaveCSS("overflow", "hidden")
  await expect(phones).toHaveAttribute("src", "/waitlist/launch-artwork.webp")
  await expect
    .poll(() =>
      phones.evaluate((image: HTMLImageElement) => image.naturalWidth)
    )
    .toBe(1024)
})
