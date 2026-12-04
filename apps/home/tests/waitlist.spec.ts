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
  const title = page.getByRole("heading", { name: heading })
  await expect(title).toBeVisible()
  await expect(title.locator("br")).toHaveCount(0)
  for (const fragment of await title.locator("span").all()) {
    await expect(fragment).toHaveCSS("display", "inline")
  }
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
  const copy = title.locator("..")
  const heroParagraphs = copy.locator(":scope > h1 ~ p")
  const email = page.getByLabel("Email address")
  const join = page.getByRole("button", {
    name: "Join the waitlist",
    exact: true,
  })
  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })
  const aboutTitle = about.getByRole("heading", { level: 2 })
  const portrait = about.getByRole("img")
  const principles = about.getByRole("heading", { name: "What to expect" })
  await expect(heroParagraphs).toHaveCount(2)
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
    const [
      artworkBox,
      copyBox,
      emailBox,
      joinBox,
      aboutTitleBox,
      portraitBox,
      principlesBox,
    ] = await Promise.all(
      [photo, copy, email, join, aboutTitle, portrait, principles].map(
        (element) => element.boundingBox()
      )
    )

    for (const box of [
      emailBox,
      joinBox,
      aboutTitleBox,
      portraitBox,
      principlesBox,
    ]) {
      expect(box!.x, `${width}px`).toBeGreaterThanOrEqual(0)
      expect(box!.x + box!.width, `${width}px`).toBeLessThanOrEqual(width)
    }
    expect(emailBox!.height, `${width}px`).toBeGreaterThanOrEqual(44)
    expect(joinBox!.height, `${width}px`).toBeGreaterThanOrEqual(44)

    const benefitColumns = await benefits
      .getByRole("list")
      .evaluate(
        (list) => getComputedStyle(list).gridTemplateColumns.split(" ").length
      )
    expect(benefitColumns, `${width}px`).toBe(
      width < 768 ? 1 : width < 1024 ? 2 : 4
    )

    if (width < 834) {
      for (const text of [copy, aboutTitle, principles]) {
        await expect(text).toHaveCSS("text-align", "center")
      }
      const availableWidth = await copy.evaluate((element) => {
        const grid = element.parentElement!
        const style = getComputedStyle(grid)
        return (
          grid.getBoundingClientRect().width -
          parseFloat(style.paddingLeft) -
          parseFloat(style.paddingRight)
        )
      })
      expect(copyBox!.width, `${width}px`).toBeCloseTo(availableWidth, 0)
      for (const paragraph of await heroParagraphs.all()) {
        expect(
          (await paragraph.boundingBox())!.width,
          `${width}px`
        ).toBeCloseTo(availableWidth, 0)
      }
      expect(copyBox!.x + copyBox!.width / 2, `${width}px`).toBeCloseTo(
        width / 2,
        0
      )
      expect(artworkBox!.x + artworkBox!.width / 2, `${width}px`).toBeCloseTo(
        width / 2,
        0
      )
      expect(artworkBox!.y, `${width}px`).toBeGreaterThan(
        copyBox!.y + copyBox!.height
      )
      expect(portraitBox!.y, `${width}px`).toBeGreaterThan(
        aboutTitleBox!.y + aboutTitleBox!.height
      )
      expect(principlesBox!.y, `${width}px`).toBeGreaterThan(
        portraitBox!.y + portraitBox!.height
      )
    } else {
      expect(artworkBox!.x, `${width}px`).toBeGreaterThan(
        copyBox!.x + copyBox!.width
      )
      expect(artworkBox!.y, `${width}px`).toBeGreaterThanOrEqual(copyBox!.y)
      expect(portraitBox!.x + portraitBox!.width, `${width}px`).toBeLessThan(
        aboutTitleBox!.x
      )
      expect(principlesBox!.x, `${width}px`).toBe(aboutTitleBox!.x)
      expect(principlesBox!.y, `${width}px`).toBeLessThan(
        portraitBox!.y + portraitBox!.height
      )
    }
  }
})

test("the waitlist uses the homepage page shell and section widths", async ({
  page,
}) => {
  await page.goto("/waitlist")

  const main = page.getByRole("main")
  const sections = main.locator(":scope > section")
  await expect(main).toHaveCSS("display", "block")
  await expect(sections).toHaveCount(3)

  for (const width of [390, 1024, 1600]) {
    await page.setViewportSize({ width, height: 1000 })
    const pageWidth = Math.min(width, 1440)
    const mainBox = (await main.boundingBox())!
    expect(mainBox.width, `${width}px`).toBe(pageWidth)
    expect(mainBox.x, `${width}px`).toBe((width - pageWidth) / 2)
    expect((await sections.first().boundingBox())!.width, `${width}px`).toBe(
      pageWidth
    )

    for (const section of [sections.nth(1), sections.nth(2)]) {
      const box = (await section.boundingBox())!
      expect(box.width, `${width}px`).toBeCloseTo(pageWidth * 0.8, 0)
      expect(box.x + box.width / 2, `${width}px`).toBeCloseTo(width / 2, 0)
    }
  }
})

test("the waitlist applies document security headers to the preview", async ({
  request,
}) => {
  const response = await request.get("/waitlist")
  expect(response.ok()).toBe(true)
  const headers = response.headers()
  expect(headers).toMatchObject({
    "referrer-policy": "strict-origin-when-cross-origin",
    "x-content-type-options": "nosniff",
    "x-frame-options": "SAMEORIGIN",
  })
  expect(headers["content-security-policy"]).toContain("base-uri 'self'")
  expect(headers["content-security-policy"]).toContain("object-src 'none'")
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'self'")
  expect(headers["content-security-policy"]).toContain("form-action 'none'")
  expect(headers["x-powered-by"]).toBeUndefined()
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

test("the email preview stacks when its column is narrow", async ({ page }) => {
  await page.goto("/waitlist")

  const preview = page.getByRole("region", { name: "Join the waitlist" })
  const email = preview.getByLabel("Email address")
  const button = preview.getByRole("button", { name: "Join the waitlist" })

  for (const [width, stacked] of [
    [767, true],
    [768, false],
    [834, true],
    [1023, false],
    [1024, false],
  ] as const) {
    await page.setViewportSize({ width, height: 900 })
    const [emailBox, buttonBox] = await Promise.all([
      email.boundingBox(),
      button.boundingBox(),
    ])
    if (stacked) {
      expect(buttonBox!.y, `${width}px`).toBeGreaterThan(
        emailBox!.y + emailBox!.height
      )
    } else {
      expect(buttonBox!.x, `${width}px`).toBeGreaterThanOrEqual(
        emailBox!.x + emailBox!.width
      )
      expect(buttonBox!.y, `${width}px`).toBeCloseTo(emailBox!.y, 0)
    }
  }
})

test("the four glow illustrations stay paired with their benefits across layouts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1400 })
  await page.goto("/waitlist")

  const benefits = page.getByRole("region", { name: "Why WeFit", exact: true })
  const items = benefits.getByRole("listitem")
  const artwork = [
    { title: "Understand your risks", image: "heart" },
    { title: "Take the right actions", image: "target" },
    { title: "Stay ahead", image: "ridge" },
    { title: "A healthier, brighter you", image: "sunrise" },
  ]
  await expect(items).toHaveCount(artwork.length)

  for (const [index, { title, image }] of artwork.entries()) {
    const item = items.nth(index)
    const illustration = item.locator("img")
    await expect(item.getByRole("heading", { name: title })).toBeVisible()
    await expect(illustration).toHaveAttribute(
      "src",
      `/waitlist/benefits-${image}.webp`
    )
    await expect(illustration).toHaveAttribute("alt", "")
    await illustration.scrollIntoViewIfNeeded()
    await expect
      .poll(() =>
        illustration.evaluate(
          (element) => (element as HTMLImageElement).naturalWidth
        )
      )
      .toBeGreaterThan(0)
  }

  for (const [width, columns] of [
    [320, 1],
    [390, 1],
    [767, 1],
    [768, 2],
    [1023, 2],
    [1024, 4],
    [1440, 4],
  ] as const) {
    await page.setViewportSize({ width, height: 1400 })
    const boxes = await Promise.all(
      (await items.all()).map((item) => item.boundingBox())
    )
    expect(new Set(boxes.map((box) => box!.x)).size, `${width}px`).toBe(columns)

    for (const item of await items.all()) {
      const title = item.getByRole("heading")
      await expect(title).toHaveCSS("text-align", "center")
      await expect(item.locator("p")).toHaveCSS("text-align", "center")
      const [imageBox, titleBox] = await Promise.all([
        item.locator("img").boundingBox(),
        title.boundingBox(),
      ])
      if (columns === 1 || columns === 4) {
        expect(titleBox!.x + titleBox!.width / 2, `${width}px`).toBeCloseTo(
          imageBox!.x + imageBox!.width / 2,
          0
        )
        expect(
          imageBox!.y + imageBox!.height,
          `${width}px`
        ).toBeLessThanOrEqual(titleBox!.y)
      } else {
        expect(imageBox!.x + imageBox!.width, `${width}px`).toBeLessThanOrEqual(
          titleBox!.x
        )
      }
    }
  }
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
    [phones, email, benefits, about].map((locator) => locator.boundingBox())
  )
  expect(phoneBox?.width).toBeGreaterThan(500)
  expect(phoneBox?.x).toBeLessThan(520)
  expect(phoneBox?.y).toBeLessThan(48)
  expect(emailBox?.x).toBeGreaterThan(70)
  expect(emailBox?.y).toBeGreaterThan(phoneBox!.y)
  expect(benefitBox?.y).toBeGreaterThan(emailBox!.y + emailBox!.height)
  expect(aboutBox?.y).toBeGreaterThan(benefitBox!.y + benefitBox!.height)
})

test("the About section pairs the older couple with the platform and principles", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1200 })
  await page.goto("/waitlist")

  const about = page.getByRole("region", {
    name: /A preventive health platform/,
  })
  const portrait = about.getByRole("img", {
    name: "An older couple smiling together by a window",
  })
  const principles = about.getByRole("heading", { name: "What to expect" })

  await expect(portrait).toHaveAttribute("src", "/waitlist/about-couple.webp")
  await portrait.scrollIntoViewIfNeeded()
  expect(
    await portrait.evaluate(
      (image) =>
        getComputedStyle(image.parentElement!, "::before").borderTopWidth
    )
  ).toBe("0px")
  await expect
    .poll(() =>
      portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth)
    )
    .toBeGreaterThan(0)
  await expect(principles).toBeInViewport()
  await expect(about.getByRole("heading", { level: 4 })).toHaveText([
    "Evidence-informed",
    "Personalised",
    "Ongoing support",
  ])
  for (const item of await about.getByRole("listitem").all()) {
    await expect(item).toHaveCSS("border-top-width", "0px")
    await expect(item).toHaveCSS("border-bottom-width", "0px")
  }
})

test("the hero preloads just the visible phone artwork", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1536 })
  await page.goto("/waitlist")

  const phones = page.getByRole("img", {
    name: "Two phones showing the WeFit Prevent home screen and Health Map",
  })
  await expect(phones).toHaveAttribute("src", "/waitlist/hero-phones.webp")
  await expect(phones).toHaveAttribute("width", "544")
  await expect(phones).toHaveAttribute("height", "628")
  await expect(
    page.locator(
      'link[rel="preload"][as="image"][href="/waitlist/hero-phones.webp"]'
    )
  ).toHaveCount(1)
  await expect
    .poll(() =>
      phones.evaluate((image: HTMLImageElement) => image.naturalWidth)
    )
    .toBe(544)
})
