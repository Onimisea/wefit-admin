import { expect, test } from "@playwright/test"

const title = "Imagine WeFit noticing what no separate app would."
const portraitAlt = "A woman in a cream sweater relaxes in warm sunlight."
const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
]
const viewportWidths = [
  ...breakpoints.flatMap((width) => [width - 1, width, width + 1]),
  1920,
]

test("compact reversed pulse dividers sit on either side of The Shift", async ({
  page,
}) => {
  await page.goto("/")

  const dividers = page.locator('[data-slot="home-section-divider"]')
  await expect(dividers).toHaveCount(2)
  const shift = page.getByRole("region", { name: "The Shift" })
  const dividerAfterShift = shift.locator("xpath=following-sibling::*[1]")
  await expect(dividerAfterShift).toHaveAttribute(
    "data-slot",
    "home-section-divider"
  )
  const howItWorks = dividerAfterShift.locator("xpath=following-sibling::*[1]")
  await expect(howItWorks.locator("#how-it-works")).toHaveCount(1)
  await expect(
    howItWorks
      .locator("xpath=following-sibling::*[1]")
      .getByRole("heading", { name: "Why People Choose WeFit" })
  ).toBeVisible()
  await expect(howItWorks).toHaveCSS(
    "border-image-source",
    /rgb\(13, 22, 19\).*rgb\(11, 12, 14\).*rgb\(13, 22, 19\)/
  )

  for (const divider of await dividers.all()) {
    const wave = divider.locator('[data-slot="separator"]')
    const glow = divider.locator(".home-section-divider-glow")
    await expect(divider).toHaveAttribute("aria-hidden", "true")
    await expect(divider).toHaveCSS(
      "background-image",
      /rgb\(13, 22, 19\).*rgb\(11, 12, 14\).*rgb\(13, 22, 19\)/
    )
    await expect(wave).toHaveCSS(
      "background-image",
      /rgb\(13, 22, 19\).*rgb\(200, 242, 41\).*rgb\(255, 107, 74\)/
    )
    await expect(wave).toHaveCSS("clip-path", /^polygon\(.* 8%,.* 90%,/)
    const [coralStroke, limeStroke] = await wave.evaluate((element) => {
      const outline = getComputedStyle(element).clipPath
      return [
        Number(outline.match(/100% calc\(52% \+ ([\d.]+)px\)/)?.[1]),
        Number(outline.match(/0px calc\(52% \+ ([\d.]+)px\)\)$/)?.[1]),
      ]
    })
    expect(coralStroke).toBeCloseTo(limeStroke / 2, 2)
    await expect(wave).toHaveCSS("transform", "matrix(-1, 0, 0, 1, 0, 0)")
    await expect(wave).toBeVisible()
    await expect(wave).toHaveCSS("pointer-events", "none")
    await expect(glow).toHaveCSS("mask-image", /rgba\(0, 0, 0, 0\.4\)/)
  }

  for (const width of viewportWidths) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 })
      const boxes = await dividers.evaluateAll((elements) =>
        elements.map((element) => element.getBoundingClientRect().toJSON())
      )
      for (const box of boxes) {
        expect(box.height).toBeGreaterThanOrEqual(64)
        expect(box.height).toBeLessThanOrEqual(96)
        expect(box.width).toBe(Math.min(width, 1440))
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    })
  }
})

test("the How It Works section renders the mockup content", async ({
  page,
}) => {
  await page.goto("/")

  const section = page.getByRole("region", { name: title })
  await expect(
    section.getByRole("heading", { name: title, level: 2 })
  ).toBeVisible()
  await expect(
    section.getByText("What it looks like when it works")
  ).toBeVisible()
  await expect(section.getByRole("listitem")).toHaveText([
    "Your sleep has been declining for three weeks.",
    "Your work hours went up over the same period.",
    "Your stress markers are higher than normal.",
    "You’ve done less exercise and ordered more takeout.",
  ])
  await expect(
    section.getByText(
      "Instead of five separate tips, WeFit sees the pattern, understands your context, and gives you one clear next step that fits your life right now — like a short sleep reset, a simpler meal plan and a realistic movement target."
    )
  ).toBeVisible()

  const portrait = section.getByRole("img", { name: portraitAlt })
  await portrait.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)
    )
    .toBe(1767)

  const navigation = page.getByRole("navigation", { name: "Main navigation" })
  await navigation.getByRole("link", { name: "How It Works" }).click()
  await expect(page).toHaveURL(/#how-it-works$/)
  await expect(section).toBeInViewport()
  await expect(section).toBeFocused()
})

test("the checklist, paragraph, and portrait reflow at the Home breakpoints", async ({
  page,
}) => {
  await page.goto("/#how-it-works")
  await page.evaluate(() => document.fonts.ready)

  const section = page.getByRole("region", { name: title })
  const heading = section.getByRole("heading", { name: title })
  const checklist = section.getByRole("list")
  const paragraph = section.getByText(/^Instead of five separate tips/)
  const portrait = section.getByRole("img", { name: portraitAlt })
  await expect(heading).toBeVisible()

  for (const width of viewportWidths) {
    await test.step(`${width}px viewport`, async () => {
      await page.setViewportSize({ width, height: 900 })
      const [sectionBox, headingBox, checklistBox, paragraphBox, portraitBox] =
        await Promise.all([
          section.boundingBox(),
          heading.boundingBox(),
          checklist.boundingBox(),
          paragraph.boundingBox(),
          portrait.boundingBox(),
        ])

      if (
        !sectionBox ||
        !headingBox ||
        !checklistBox ||
        !paragraphBox ||
        !portraitBox
      ) {
        throw new Error("Expected the full section to remain visible")
      }

      expect(checklistBox.y).toBeGreaterThan(headingBox.y + headingBox.height)

      if (width < 768) {
        expect(paragraphBox.y).toBeGreaterThan(
          checklistBox.y + checklistBox.height
        )
      } else {
        expect(paragraphBox.x).toBeGreaterThan(
          checklistBox.x + checklistBox.width
        )
      }

      if (width < 1024) {
        expect(portraitBox.y).toBeGreaterThanOrEqual(
          paragraphBox.y + paragraphBox.height
        )
      } else {
        expect(portraitBox.x).toBeGreaterThanOrEqual(
          paragraphBox.x + paragraphBox.width
        )
        expect(portraitBox.x + portraitBox.width).toBeCloseTo(
          sectionBox.x + sectionBox.width,
          1
        )
        expect(portraitBox.y + portraitBox.height).toBeCloseTo(
          sectionBox.y + sectionBox.height,
          1
        )
      }

      expect(portraitBox.width / portraitBox.height).toBeCloseTo(1767 / 890, 2)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    })
  }
})
