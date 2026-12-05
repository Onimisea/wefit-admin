import { expect, test } from "@playwright/test"

test("the admin root uses WeFit's shared styles and fits its breakpoints", async ({
  page,
}) => {
  test.fixme(true, "Requires a verified staff web session from Core")
  const response = await page.goto("/")
  expect(response?.ok()).toBe(true)
  await expect(page).toHaveTitle("Admin Dashboard | WeFit")
  const heading = page.getByRole("heading", { level: 1 })
  await expect(heading).toHaveText("Admin Dashboard")
  await expect(heading).toHaveCSS("font-family", /Fraunces/)
  await expect(page.locator("body")).toHaveCSS("font-family", /Andika/)
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(13, 22, 19)"
  )
  await expect(page.getByRole("main")).toHaveCSS(
    "background-image",
    /linear-gradient/
  )

  const breakpoints = [
    320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
  ]
  for (const breakpoint of breakpoints) {
    for (const width of [breakpoint - 1, breakpoint, breakpoint + 1]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(heading).toBeVisible()
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    }
  }
})
