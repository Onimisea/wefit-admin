import { expect, test } from "@playwright/test"

test("the homepage preloads its hero artwork", async ({ page }) => {
  await page.goto("/")
  await expect(
    page.locator('link[rel="preload"][as="image"][href="/home/hero.webp"]')
  ).toHaveAttribute("fetchpriority", "high")
})

test("the hero uses width-based Tailwind breakpoint prefixes", async ({
  page,
}) => {
  await page.goto("/")

  const hero = page.getByRole("region", { name: /^Stop Juggling/ })
  await expect(hero.getByRole("heading", { level: 1 })).toHaveClass(/\bmd:/)
  const deviceClasses = await hero.evaluate((element) =>
    [element, ...element.querySelectorAll("[class]")].flatMap((node) =>
      [...node.classList].filter((name) =>
        /^(mobile|tablet|desktop)[^:]*:/.test(name)
      )
    )
  )
  expect(deviceClasses).toEqual([])
})

test("the hero sizes and centers its contents across breakpoints", async ({
  page,
}) => {
  await page.goto("/")
  const hero = page.getByRole("region", { name: /^Stop Juggling/ })
  const heading = hero.getByRole("heading", { level: 1 })
  const content = heading.locator("..")
  const intro = content.getByText(/^WeFit is a whole-person platform/)
  const privacy = content
    .locator("p")
    .filter({ hasText: /^Founding members get/ })
  const earlyAccess = content.getByRole("link", {
    name: "Join WeFit Early Access",
  })

  for (const [width, widthRatio] of [
    [320, 1],
    [390, 1],
    [767, 1],
    [768, 0.8],
    [833, 0.8],
    [834, 0.7],
    [835, 0.7],
    [1023, 0.7],
    [1024, 0.6],
    [1280, 0.6],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    const heroBox = (await hero.boundingBox())!
    const contentBox = (await content.boundingBox())!
    expect(contentBox.width, `wrapper width at ${width}px`).toBeCloseTo(
      heroBox.width * widthRatio,
      1
    )
    const introBox = (await intro.boundingBox())!
    const privacyBox = (await privacy.boundingBox())!
    expect(
      privacyBox.width,
      `founding member paragraph at ${width}px`
    ).toBeCloseTo(introBox.width * (width < 440 ? 0.9 : 0.75), 1)
    const privacyFontSize =
      width < 768 ? "10px" : width < 1280 ? "12px" : "14px"
    expect(
      await privacy.evaluate((element) => getComputedStyle(element).fontSize)
    ).toBe(privacyFontSize)
    if (width < 768) await expect(heading).toHaveCSS("font-size", "22px")
    const expectedGutter =
      width < 1024 ? (heroBox.width - contentBox.width) / 2 : 0
    expect(contentBox.x - heroBox.x, `left gutter at ${width}px`).toBeCloseTo(
      expectedGutter,
      1
    )
    if (width < 1024) {
      for (const text of [heading, intro, privacy]) {
        expect(
          await text.evaluate((element) => getComputedStyle(element).textAlign)
        ).toBe("center")
      }
      const buttonBox = (await earlyAccess.boundingBox())!
      expect(buttonBox.x + buttonBox.width / 2).toBeCloseTo(
        contentBox.x + contentBox.width / 2,
        1
      )
    }
  }
})

test("hero artwork resize eases in both directions at 1280px", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/", { waitUntil: "networkidle" })

  const artwork = page.getByTestId("home-hero-artwork")
  await expect(artwork).toHaveCSS("background-size", "auto 94%")

  for (const [width, size] of [
    [1279, 84],
    [1280, 94],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    await expect
      .poll(
        () =>
          artwork.evaluate((element) => {
            const size = Number.parseFloat(
              getComputedStyle(element).backgroundSize.split(" ")[1] ?? ""
            )
            return size > 84 && size < 94
          }),
        { intervals: [16], timeout: 800 }
      )
      .toBe(true)
    await expect(artwork).toHaveCSS("background-size", `auto ${size}%`)
  }
})

test("hero artwork resize applies immediately with reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto("/", { waitUntil: "networkidle" })

  const artwork = page.getByTestId("home-hero-artwork")
  await expect(artwork).toHaveCSS("background-size", "auto 94%")
  await page.setViewportSize({ width: 1279, height: 900 })
  const sizes = await artwork.evaluate(async (element) => {
    const sizes = []
    for (let frame = 0; frame < 4; frame += 1) {
      await new Promise(requestAnimationFrame)
      sizes.push(getComputedStyle(element).backgroundSize)
    }
    return sizes
  })
  expect(sizes).toEqual(Array(4).fill("auto 84%"))
})

for (const width of [320, 390, 767, 768, 834, 1023, 1024, 1440]) {
  test(`the hero keeps its portrait and glow inside transparent edges at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto("/")

    const hero = page.getByRole("region", { name: /^Stop Juggling/ })
    const content = hero.getByRole("heading", { level: 1 }).locator("..")
    const artwork = hero.getByTestId("home-hero-artwork")
    await expect(
      content.getByText(/^WeFit is a whole-person platform/)
    ).toHaveCSS("max-width", "none")
    await expect(content).toContainText("Your data is yours.")
    await expect(
      content.getByRole("link", { name: "Join WeFit Early Access" })
    ).toBeVisible()
    await expect(artwork).toBeVisible()
    const heroBox = (await hero.boundingBox())!
    const contentBox = (await content.boundingBox())!
    const artworkBox = (await artwork.boundingBox())!
    expect(artworkBox.width).toBe(heroBox.width)
    expect(artworkBox.x).toBe(heroBox.x)
    if (width < 1024) {
      expect(artworkBox.y).toBeGreaterThanOrEqual(
        contentBox.y + contentBox.height
      )
    } else {
      expect(artworkBox.y).toBe(heroBox.y)
      expect(artworkBox.height).toBe(heroBox.height)
      const heroCenter = heroBox.y + heroBox.height / 2
      const contentCenter = contentBox.y + contentBox.height / 2
      expect(Math.abs(contentCenter - heroCenter)).toBeLessThan(1)
    }
    const { topOpacity, leftOpacity, portrait, coralGlow, limeGlow } =
      await artwork.evaluate(async (element) => {
        const background = getComputedStyle(element).backgroundImage
        const source = background.match(/url\("([^"]+)"\)/)?.[1]
        if (!source) throw new Error("Missing hero artwork URL")

        const image = new Image()
        image.src = source
        await image.decode()

        const canvas = document.createElement("canvas")
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const context = canvas.getContext("2d")
        if (!context) throw new Error("Unable to sample hero artwork pixels")
        context.drawImage(image, 0, 0)

        const maxOpacity = ({ data }: ImageData) =>
          Math.max(...data.filter((_, index) => index % 4 === 3))
        const sample = (x: number, y: number) => {
          const [red = 0, green = 0, blue = 0, opacity = 0] =
            context.getImageData(
              Math.floor(canvas.width * x),
              Math.floor(canvas.height * y),
              1,
              1
            ).data
          return { red, green, blue, opacity }
        }

        return {
          topOpacity: maxOpacity(context.getImageData(0, 0, canvas.width, 1)),
          leftOpacity: maxOpacity(context.getImageData(0, 0, 1, canvas.height)),
          portrait: sample(0.76, 0.33),
          coralGlow: sample(0.87, 0.2),
          limeGlow: sample(0.85, 0.557),
        }
      })

    expect(topOpacity).toBe(0)
    expect(leftOpacity).toBe(0)
    expect(portrait.opacity).toBe(255)
    expect(coralGlow.opacity).toBe(255)
    expect(coralGlow.red - coralGlow.green).toBeGreaterThan(60)
    expect(limeGlow.opacity).toBe(255)
    expect(limeGlow.green - limeGlow.blue).toBeGreaterThan(120)
  })
}
