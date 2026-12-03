import { expect, test } from "@playwright/test"

const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 768, 800, 834, 1024, 1280, 1366, 1440,
]
const viewportWidths = [
  ...breakpoints.flatMap((width) => [width - 1, width, width + 1]),
  1920,
]
const roundingTolerance = 0.05

test("the home Problem section puts copy first on narrow screens and uses two columns from 1024px", async ({
  page,
}) => {
  await page.goto("/")

  const heading = page.locator("#problem-title")
  const copy = heading.locator("..")
  const section = copy.locator("..")
  const artwork = section.getByRole("img").locator("..")
  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 })
    const copyBox = (await copy.boundingBox())!
    const sectionBox = (await section.boundingBox())!
    const artworkBox = (await artwork.boundingBox())!

    const textAlignments = await copy
      .locator("p, h2")
      .evaluateAll((elements) =>
        elements.map((element) => getComputedStyle(element).textAlign)
      )
    const textAlignment = width < 1024 ? "center" : "left"
    expect(textAlignments, `${width}px`).toEqual(Array(5).fill(textAlignment))

    for (const box of [copyBox, artworkBox]) {
      expect(box.x, `${width}px`).toBeGreaterThanOrEqual(
        sectionBox.x - roundingTolerance
      )
      expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(
        sectionBox.x + sectionBox.width + roundingTolerance
      )
    }

    if (width < 1024) {
      const firstPhrase = (await heading
        .getByText("You’re trying to do the", { exact: true })
        .boundingBox())!
      const highlightedPhrase = (await heading
        .getByText("right things.", { exact: true })
        .boundingBox())!
      expect(highlightedPhrase.y, `${width}px`).toBeGreaterThanOrEqual(
        firstPhrase.y + firstPhrase.height - roundingTolerance
      )
      expect(artworkBox.y, `${width}px`).toBeGreaterThan(
        copyBox.y + copyBox.height
      )
      for (const box of [copyBox, artworkBox]) {
        expect(box.x + box.width / 2, `${width}px`).toBeCloseTo(
          sectionBox.x + sectionBox.width / 2,
          1
        )
      }
    } else {
      expect(copyBox.x, `${width}px`).toBeGreaterThan(
        artworkBox.x + artworkBox.width
      )
      expect(copyBox.y + copyBox.height / 2).toBeCloseTo(
        artworkBox.y + artworkBox.height / 2,
        1
      )
    }

    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      `${width}px`
    ).toBe(width)
  }
})

test("the Problem section loads the trimmed phone artwork", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto("/")

  const section = page
    .locator("section")
    .filter({ has: page.locator("#problem-title") })
  const artwork = section.getByRole("img")
  expect(await artwork.getAttribute("src")).toBe("/home/problem-artwork.png")
  await artwork.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      artwork.evaluate((image: HTMLImageElement) => [
        image.naturalWidth,
        image.naturalHeight,
      ])
    )
    .toEqual([1109, 1162])
  await expect(artwork).toHaveCSS("position", "absolute")
  const frame = artwork.locator("..")
  await expect(frame).toHaveCSS("overflow", "clip")
  const artBox = (await artwork.boundingBox())!
  const frameBox = (await frame.boundingBox())!
  expect(artBox.y + artBox.height).toBeGreaterThan(frameBox.y + frameBox.height)
})

test("the curved glow sits at the bottom right of the Problem section", async ({
  page,
}) => {
  await page.goto("/")

  const section = page
    .locator("section")
    .filter({ has: page.locator("#problem-title") })
  const glow = section.locator(
    ':scope > img[src="/home/problem-corner-glow.png"]'
  )
  await expect(glow).toHaveAttribute("alt", "")
  await expect(glow).toHaveCSS("position", "absolute")
  await glow.scrollIntoViewIfNeeded()
  await expect
    .poll(() =>
      glow.evaluate((image: HTMLImageElement) => [
        image.naturalWidth,
        image.naturalHeight,
      ])
    )
    .toEqual([1036, 339])

  for (const width of viewportWidths) {
    await page.setViewportSize({ width, height: 900 })
    const sectionBox = (await section.boundingBox())!
    const glowBox = (await glow.boundingBox())!
    expect(glowBox.x + glowBox.width, `${width}px`).toBeCloseTo(
      sectionBox.x + sectionBox.width,
      1
    )
    expect(glowBox.y + glowBox.height, `${width}px`).toBeCloseTo(
      sectionBox.y + sectionBox.height,
      1
    )
  }
})
