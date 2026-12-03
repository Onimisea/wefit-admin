import { expect, test } from "@playwright/test"

const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 960, 1024, 1280, 1366, 1440,
]
const viewportWidths = [
  ...breakpoints.flatMap((width) => [width - 1, width, width + 1]),
  1920,
]
const roundingTolerance = 0.05

test("the Chain Reaction stacks on mobile and doubles the tablet column gap", async ({
  page,
}) => {
  await page.goto("/")

  const section = page.getByRole("region", {
    name: "Here’s what actually happens in a life.",
  })
  const heading = section.getByRole("heading", { level: 2 })
  const copy = heading.locator("..")
  const sequence = section.getByRole("list", { name: "The chain reaction" })
  const steps = sequence.getByRole("listitem")
  const quote = section.locator("blockquote")

  await expect(steps).toHaveText([
    "Financial pressure",
    "Work stress",
    "Poor sleep",
    "Less exercise",
    "Worse diet",
    "Higher blood pressure",
    "Lower focus",
  ])
  await expect(quote).toHaveText(
    "You can’t fix a connected system one piece at a time."
  )

  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 })
    const sectionBox = (await section.boundingBox())!
    const copyBox = (await copy.boundingBox())!
    const sequenceBox = (await sequence.boundingBox())!
    const quoteBox = (await quote.boundingBox())!
    const firstStep = (await steps.first().boundingBox())!
    const lastStep = (await steps.last().boundingBox())!

    await expect(quote).toHaveCSS("text-align", "center")
    expect(quoteBox.x + quoteBox.width / 2, `${width}px`).toBeCloseTo(
      sequenceBox.x + sequenceBox.width / 2,
      1
    )

    const textAlignments = await copy.evaluate((element) =>
      Array.from(
        element.querySelectorAll("p, h2"),
        (text) => getComputedStyle(text).textAlign
      )
    )
    expect(textAlignments, `${width}px`).toEqual(
      Array(3).fill(width < 800 ? "center" : "left")
    )

    for (const box of [copyBox, sequenceBox, quoteBox]) {
      expect(box.x, `${width}px`).toBeGreaterThanOrEqual(
        sectionBox.x - roundingTolerance
      )
      expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(
        sectionBox.x + sectionBox.width + roundingTolerance
      )
    }

    if (width < 800) {
      await expect(section).toHaveCSS("row-gap", "66px")
      expect(sequenceBox.y, `${width}px`).toBeCloseTo(
        copyBox.y + copyBox.height + 66,
        1
      )
    } else {
      await expect(section).toHaveCSS(
        "column-gap",
        width < 1024 ? "64px" : "32px"
      )
      expect(sequenceBox.x, `${width}px`).toBeGreaterThan(
        copyBox.x + copyBox.width
      )
      expect(sequenceBox.y, `${width}px`).toBeLessThan(
        copyBox.y + copyBox.height
      )
      expect(sequenceBox.y + sequenceBox.height, `${width}px`).toBeGreaterThan(
        copyBox.y
      )
    }

    if (width < 1024) {
      expect(lastStep.y, `${width}px`).toBeGreaterThan(firstStep.y)
    } else {
      expect(lastStep.x, `${width}px`).toBeGreaterThan(firstStep.x)
      expect(lastStep.y, `${width}px`).toBeCloseTo(firstStep.y, 1)
    }

    expect(quoteBox.y, `${width}px`).toBeGreaterThan(
      sequenceBox.y + sequenceBox.height
    )
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px`
    ).toBe(width)
  }
})

test("the sequence places gradient-bordered icons above labels and chevrons between steps", async ({
  page,
}) => {
  await page.goto("/")

  const section = page.getByRole("region", {
    name: "Here’s what actually happens in a life.",
  })
  const sequence = section.getByRole("list", { name: "The chain reaction" })
  const steps = sequence.getByRole("listitem")
  const chevrons = sequence.locator("svg.lucide-chevron-right:visible")
  const quote = section.locator("blockquote")
  await expect(steps).toHaveCount(7)

  for (const width of [
    320, 359, 360, 361, 439, 440, 767, 768, 959, 960, 961, 1023, 1024, 1440,
  ]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(chevrons).toHaveCount(6)
    await expect(quote).toHaveCSS("border-left-width", "0px")
    const quoteSize = width < 768 ? "16px" : width < 1280 ? "20px" : "24px"
    await expect(quote).toHaveCSS("font-size", quoteSize)

    const items = await steps.all()
    const icons = await Promise.all(
      items.map(
        async (step) => (await step.locator("svg").first().boundingBox())!
      )
    )
    const columns = width < 360 ? 2 : width < 960 ? 3 : width < 1024 ? 4 : 7

    for (const [index, step] of items.entries()) {
      const icon = step.locator("svg").first()
      const label = step.locator(":scope > span:not([aria-hidden])")
      const chevron = step.locator(":scope > svg.lucide-chevron-right")
      const rowExit = step.locator(":scope > span[aria-hidden=true]:empty")
      const rowEntry = step.locator("span svg.lucide-chevron-right")
      await expect(icon).toBeVisible()
      await expect(icon).toHaveAttribute("aria-hidden", "true")
      await expect(icon).toHaveCSS(
        "background-image",
        /linear-gradient\(to right, rgb\(255, 107, 74\), rgb\(200, 242, 41\)\)/
      )
      await expect(icon).toHaveCSS("background-clip", "padding-box, border-box")

      const iconBox = icons[index]!
      const labelBox = (await label.boundingBox())!
      const rowStart = index - (index % columns)
      expect(iconBox.y, `${width}px`).toBeCloseTo(icons[rowStart]!.y, 1)
      expect(labelBox.y, `${width}px`).toBeGreaterThan(
        iconBox.y + iconBox.height
      )
      expect(iconBox.x + iconBox.width / 2, `${width}px`).toBeCloseTo(
        labelBox.x + labelBox.width / 2,
        1
      )

      if (index > 0 && index === rowStart) {
        expect(iconBox.y, `${width}px`).toBeGreaterThan(icons[index - 1]!.y)
        await expect(rowEntry).toBeVisible()
        const entryBox = (await rowEntry.boundingBox())!
        expect(entryBox.x + entryBox.width, `${width}px`).toBeLessThanOrEqual(
          iconBox.x + roundingTolerance
        )
        expect(entryBox.y + entryBox.height / 2, `${width}px`).toBeCloseTo(
          iconBox.y + iconBox.height / 2,
          1
        )
      } else {
        await expect(rowEntry).toBeHidden()
      }

      const nextIcon = icons[index + 1]
      if (!nextIcon) {
        await expect(chevron).toBeHidden()
        await expect(rowExit).toBeHidden()
        continue
      }

      if ((index + 1) % columns === 0) {
        await expect(chevron).toBeHidden()
        await expect(rowExit).toBeVisible()
        const exitBox = (await rowExit.boundingBox())!
        const line = await rowExit.evaluate((element) => {
          const { width, right, bottom } = getComputedStyle(element, "::after")
          return [parseFloat(width), parseFloat(right), parseFloat(bottom)]
        })
        const nextEntry = (await items[index + 1]!.locator(
          "span svg.lucide-chevron-right"
        )
          .locator("..")
          .boundingBox())!
        expect(
          exitBox.x + exitBox.width - line[1]! - line[0]!,
          `${width}px`
        ).toBeCloseTo(nextEntry.x, 1)
        expect(exitBox.y + exitBox.height - line[2]!, `${width}px`).toBeCloseTo(
          nextEntry.y,
          1
        )
        continue
      }

      await expect(rowExit).toBeHidden()
      const chevronBox = (await chevron.boundingBox())!
      expect(chevronBox.x).toBeGreaterThan(iconBox.x + iconBox.width)
      expect(chevronBox.x + chevronBox.width).toBeLessThan(nextIcon.x)
      expect(chevronBox.y + chevronBox.height / 2).toBeCloseTo(
        iconBox.y + iconBox.height / 2,
        1
      )
    }
  }

  await expect(section.locator("img")).toHaveCount(0)
})
