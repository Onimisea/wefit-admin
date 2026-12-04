import { expect, test } from "@playwright/test"

const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
]
const viewportWidths = [
  ...breakpoints.flatMap((width) => [width - 1, width, width + 1]),
  1920,
]

test("The Shift follows the Chain Reaction with the approved diagram and context copy", async ({
  page,
}) => {
  await page.goto("/")

  const chainReaction = page.getByRole("region", {
    name: "Here’s what actually happens in a life.",
  })
  const section = page.getByRole("region", { name: "The Shift" })
  const heading = section.getByRole("heading", { name: "The Shift", level: 2 })
  await expect(heading).toBeVisible()
  await expect(heading).toHaveCSS("text-transform", "uppercase")

  const divider = chainReaction.locator("xpath=following-sibling::*[1]")
  await expect(divider).toHaveAttribute("data-slot", "home-section-divider")
  await expect(
    divider.locator("xpath=following-sibling::*[1]")
  ).toHaveAttribute("aria-labelledby", "shift-title")

  await expect(section.getByRole("img")).toHaveCount(1)
  const diagram = section.getByRole("img", { name: /health.*growth.*life/i })
  await expect(diagram).toHaveAttribute("src", "/home/wefit-shift-diagram.webp")
  await diagram.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      diagram.evaluate((image: HTMLImageElement) => [
        image.naturalWidth,
        image.naturalHeight,
      ])
    )
    .toEqual([1384, 1037])

  await expect(section.locator("p")).toHaveText([
    "All of it sits inside your Context — your family, your community, your money, your time, your location, your access to care.",
    "All of it is connected by one intelligence layer that sees how the pieces fit together.",
    "WeFit was built with licensed professionals, including clinical advisors, wellbeing experts, and health and life specialists.",
  ])
  await expect(section.locator("strong")).toHaveText([
    "Context",
    "one intelligence layer",
    "licensed professionals",
  ])
  await expect(section.locator("strong").last()).toHaveCSS(
    "color",
    "rgb(200, 242, 41)"
  )

  await expect(
    page.getByRole("region", { name: "WeFit advisors" })
  ).toHaveCount(0)
  await expect(
    section.getByRole("heading", { name: "Built with licensed professionals" })
  ).toHaveCount(0)
  await expect(section.getByRole("list")).toHaveCount(0)
})

test("The Shift keeps the advisors under the intelligence paragraph across breakpoints", async ({
  page,
}) => {
  await page.goto("/")

  const section = page.getByRole("region", { name: "The Shift" })
  const heading = section.getByRole("heading", { name: "The Shift", level: 2 })
  const diagram = section.getByRole("img", { name: /health.*growth.*life/i })
  const paragraphs = section.locator("p")
  const context = paragraphs.first()
  const intelligence = paragraphs.nth(1)
  const rightColumn = intelligence.locator("..")
  const advisors = rightColumn.locator("p").nth(1)
  await expect(advisors).toBeVisible()
  await expect(diagram).toBeVisible()
  await expect(section.locator(":scope > *")).toHaveCount(4)
  await expect(heading).toHaveCSS("text-align", "center")
  await expect(section).toHaveCSS("align-items", "center")

  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 })
    const sectionBox = (await section.boundingBox())!
    const headingBox = (await heading.boundingBox())!
    const contextBox = (await context.boundingBox())!
    const intelligenceBox = (await intelligence.boundingBox())!
    const rightColumnBox = (await rightColumn.boundingBox())!
    const advisorsBox = (await advisors.boundingBox())!
    const diagramBox = (await diagram.boundingBox())!
    const columnWidths = await section.evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(" ").map(parseFloat)
    )

    await expect(context).toHaveCSS("text-align", "center")
    await expect(intelligence).toHaveCSS("text-align", "center")
    expect(advisorsBox.y, `${width}px`).toBeGreaterThan(
      intelligenceBox.y + intelligenceBox.height
    )
    expect(advisorsBox.x + advisorsBox.width / 2, `${width}px`).toBeCloseTo(
      intelligenceBox.x + intelligenceBox.width / 2,
      1
    )
    expect(columnWidths, `${width}px`).toHaveLength(width < 800 ? 1 : 3)
    expect(diagramBox.width, `${width}px`).toBeLessThanOrEqual(384.05)
    const sectionCenter = sectionBox.x + sectionBox.width / 2
    expect(headingBox.x + headingBox.width / 2, `${width}px`).toBeCloseTo(
      sectionCenter,
      1
    )
    expect(headingBox.y + headingBox.height, `${width}px`).toBeLessThan(
      Math.min(contextBox.y, diagramBox.y, intelligenceBox.y)
    )
    expect(diagramBox.x + diagramBox.width / 2, `${width}px`).toBeCloseTo(
      sectionCenter,
      1
    )

    if (width >= 800) {
      await expect(section).toHaveCSS("justify-content", "center")
      expect(sectionBox.width, `${width}px`).toBeGreaterThan(
        columnWidths.reduce((sum, columnWidth) => sum + columnWidth, 0)
      )
      const columnGap = sectionBox.width * 0.05
      expect(
        diagramBox.x - contextBox.x - contextBox.width,
        `${width}px`
      ).toBeCloseTo(columnGap, 1)
      expect(
        intelligenceBox.x - diagramBox.x - diagramBox.width,
        `${width}px`
      ).toBeCloseTo(columnGap, 1)
      const leftInset = contextBox.x - sectionBox.x
      const rightInset =
        sectionBox.x +
        sectionBox.width -
        intelligenceBox.x -
        intelligenceBox.width
      expect(rightInset, `${width}px`).toBeCloseTo(leftInset, 1)
      for (const box of [contextBox, rightColumnBox]) {
        expect(box.y + box.height / 2, `${width}px`).toBeCloseTo(
          diagramBox.y + diagramBox.height / 2,
          1
        )
      }
    } else {
      expect(diagramBox.y, `${width}px`).toBeGreaterThan(
        contextBox.y + contextBox.height
      )
      expect(intelligenceBox.y, `${width}px`).toBeGreaterThan(
        diagramBox.y + diagramBox.height
      )
      for (const box of [contextBox, intelligenceBox]) {
        expect(box.x + box.width / 2, `${width}px`).toBeCloseTo(
          sectionCenter,
          1
        )
      }
    }

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px`
    ).toBe(width)
  }
})
