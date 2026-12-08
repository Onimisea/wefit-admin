import { expect, test } from "@playwright/test"

const artwork = [
  "header-arc",
  "pulse",
  "sidebar-arc",
  "waitlist-card",
  "members-card",
  "lower-ambient",
]

const breakpoints = [
  320, 360, 375, 390, 393, 412, 440, 640, 768, 800, 834, 960, 1024, 1280, 1366,
  1440, 1536,
]

test("the sidebar stays beside the unavailable Overview state", async ({
  page,
  baseURL,
}) => {
  const session = process.env.PLAYWRIGHT_ADMIN_UNAVAILABLE_SESSION
  test.skip(
    !session,
    "Requires a staff session with an unavailable Overview fixture"
  )

  await page.context().addCookies([
    {
      name: "__Host-wefit_admin",
      value: session!,
      domain: new URL(baseURL!).hostname,
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ])

  await page.goto("/")
  const status = page.getByRole("status").filter({
    hasText: "Overview data is currently unavailable.",
  })
  const main = page.getByRole("main")
  const sidebar = page.getByRole("complementary", { name: "Admin sidebar" })
  await expect(status).toBeVisible()
  const navigation = sidebar.getByRole("navigation", {
    name: "Admin navigation",
  })
  await expect(
    navigation.getByRole("link", { name: "Waitlist" })
  ).toHaveAttribute("href", "/waitlists")
  for (const name of ["Users", "Admins"]) {
    const item = navigation.getByRole("link", { name })
    await expect(item).toBeDisabled()
    await expect(item).not.toHaveAttribute("href", /.+/)
  }
  await expect(
    page
      .getByRole("button", { name: "Account menu", exact: true })
      .locator('[data-slot="avatar-fallback"]')
  ).toHaveText("A")
  await page.getByRole("button", { name: "Notifications", exact: true }).click()
  await expect(
    page.getByRole("dialog", { name: "Notifications" })
  ).toContainText("Notifications are currently unavailable.")
  await page.keyboard.press("Escape")
  for (const height of [900, 1200]) {
    for (const breakpoint of breakpoints) {
      for (const width of [breakpoint - 1, breakpoint, breakpoint + 1]) {
        if (width >= 1024) continue
        await page.setViewportSize({ width, height })
        await expect(sidebar).toBeInViewport()
        await expect(main).toBeInViewport()
        expect((await main.boundingBox())!.y).toBe(0)
        await expect(sidebar).toHaveCSS("width", "80px")
        await expect(status).toBeInViewport()
      }
    }
  }
})

test("the former Overview glow images are no longer public", async ({
  request,
}) => {
  for (const name of artwork) {
    const response = await request.get(`/overview/${name}.webp`, {
      maxRedirects: 0,
    })
    expect(response.status()).toBe(303)
  }
})

test("the protected Overview fits the shared breakpoints", async ({
  page,
  baseURL,
}) => {
  const session = process.env.PLAYWRIGHT_ADMIN_SESSION
  test.skip(
    !session,
    "Requires a verified staff web session and an Overview API fixture"
  )

  await page.context().addCookies([
    {
      name: "__Host-wefit_admin",
      value: session!,
      domain: new URL(baseURL!).hostname,
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ])

  const response = await page.goto("/")
  expect(response?.ok()).toBe(true)
  const heading = page.getByRole("heading", { level: 1, name: "Overview" })
  const sidebar = page.getByRole("complementary", { name: "Admin sidebar" })
  const main = page.getByRole("main")
  const toggle = page.getByRole("button", { name: "Toggle sidebar" })
  const navigation = sidebar.getByRole("navigation", {
    name: "Admin navigation",
  })
  await expect(main.locator("..")).toHaveCSS("display", "flex")
  await expect(main.locator("..")).toHaveCSS("flex-direction", "row")
  await expect(heading).toBeVisible()
  await expect(
    page.getByRole("navigation", { name: "Admin navigation" })
  ).toBeVisible()
  const account = page.getByRole("button", {
    name: "Account menu",
    exact: true,
  })
  await expect(account.locator('[data-slot="avatar-fallback"]')).toHaveText("A")
  const avatar = account.locator('[data-slot="avatar"]')
  const avatarInitial = avatar.locator('[data-slot="avatar-fallback"]')
  await expect(avatarInitial).toHaveCSS("background-color", "rgb(16, 59, 47)")
  await expect(avatarInitial).toHaveCSS("color", "rgb(255, 255, 255)")
  const bell = page.getByRole("button", { name: "Notifications, 1 unread" })
  const divider = page.getByRole("separator")
  async function expectToolbarAlignment() {
    const [avatarBox, bellIconBox, dividerBox] = await Promise.all([
      avatar.boundingBox(),
      bell.locator("svg").boundingBox(),
      divider.boundingBox(),
    ])
    expect(avatarBox).not.toBeNull()
    expect(bellIconBox).not.toBeNull()
    expect(dividerBox).not.toBeNull()
    const center = (box: { y: number; height: number }) =>
      box.y + box.height / 2
    expect(center(bellIconBox!)).toBeCloseTo(center(avatarBox!), 0)
    expect(center(dividerBox!)).toBeCloseTo(center(avatarBox!), 0)
    expect(dividerBox!.x).toBeGreaterThan(bellIconBox!.x + bellIconBox!.width)
    expect(avatarBox!.x).toBeGreaterThan(dividerBox!.x + dividerBox!.width)
  }
  await account.press("Enter")
  const menu = page.getByRole("menu", { name: "Account menu" })
  await expect(menu.getByRole("menuitem")).toHaveText(["Profile", "Sign Out"])
  const profile = menu.getByRole("menuitem", { name: "Profile" })
  await expect(profile).toBeDisabled()
  await expect(profile).not.toHaveAttribute("href", /.+/)
  await expect(menu.getByRole("menuitem", { name: "Sign Out" })).toBeFocused()
  await page.keyboard.press("Escape")
  await page.goto("/profile")
  await expect(page).toHaveURL(/\/profile$/)
  await expect(
    page.getByRole("heading", { name: "Profile", exact: true })
  ).toBeVisible()
  await expect(page.getByText("admin.fixture@example.com")).toBeVisible()
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: "Recent waitlist signups" })
  ).toBeVisible()
  await expect(
    page.getByRole("heading", { name: "Recent member signups" })
  ).toBeVisible()
  const charts = page.locator(".recharts-wrapper")
  await expect(charts).toHaveCount(2)
  for (const chart of await charts.all()) {
    await expect
      .poll(async () => (await chart.boundingBox())?.width)
      .toBeGreaterThan(0)
  }

  await page.setViewportSize({ width: 1551, height: 1014 })
  const desktopToggle = (await toggle.boundingBox())!
  expect(
    (await heading.boundingBox())!.y - (desktopToggle.y + desktopToggle.height)
  ).toBeCloseTo(40, 0)
  const accountBox = (await account.boundingBox())!
  const bellBox = (await page
    .getByRole("button", { name: "Notifications, 1 unread" })
    .boundingBox())!
  expect(accountBox.y).toBeLessThan(40)
  expect(1551 - (accountBox.x + accountBox.width)).toBeLessThan(60)
  expect(bellBox.x + bellBox.width).toBeLessThan(accountBox.x)
  const overviewContent = main.locator(".overview-content")
  await expect(overviewContent).toHaveCSS("background-image", "none")
  const headerGlow = overviewContent.locator(
    '[data-slot="overview-header-glow"]'
  )
  await expect(headerGlow).toBeVisible()
  await expect(headerGlow).toHaveAttribute("aria-hidden", "true")
  await expect(headerGlow).toHaveCSS("pointer-events", "none")
  const contentBox = (await overviewContent.boundingBox())!
  const glowBox = (await headerGlow.boundingBox())!
  expect(glowBox.y).toBe(contentBox.y)
  expect(glowBox.x + glowBox.width).toBeCloseTo(contentBox.x + contentBox.width)
  expect(glowBox.width).toBeCloseTo(448)
  const headerGlowLayers = () =>
    headerGlow.evaluate((element) => {
      const arc = getComputedStyle(element, "::before")
      const ambient = getComputedStyle(element, "::after")
      return {
        backgroundImage: arc.backgroundImage,
        maskImage: arc.maskImage,
        ambientImage: ambient.backgroundImage,
        ambientOpacity: ambient.opacity,
      }
    })
  const arc = await headerGlowLayers()
  expect(arc.backgroundImage).toMatch(/^linear-gradient\(/)
  expect(arc.maskImage).toMatch(/^radial-gradient\(/)
  expect(arc.ambientOpacity).toBe("0.45")
  await expect
    .poll(async () => (await headerGlowLayers()).maskImage)
    .not.toBe(arc.maskImage)
  await expect
    .poll(async () => (await headerGlowLayers()).ambientImage)
    .not.toBe(arc.ambientImage)
  await expect(
    overviewContent.locator('[data-slot="overview-glow"]')
  ).toHaveCount(0)
  const artLayers = await overviewContent.evaluate((node) =>
    ["::before", "::after"].map(
      (pseudo) => getComputedStyle(node, pseudo).backgroundImage
    )
  )
  expect(artLayers).toEqual(["none", "none"])
  await expect(
    overviewContent.locator('[data-slot="pulse-divider"]')
  ).toHaveCount(0)
  for (const element of [
    heading.locator("../.."),
    page.getByRole("heading", { name: "Waitlist", exact: true }).locator(".."),
    page.getByRole("heading", { name: "Member users" }).locator(".."),
  ]) {
    const decorativeLayers = await element.evaluate((node) =>
      ["::before", "::after"].map(
        (pseudo) => getComputedStyle(node, pseudo).backgroundImage
      )
    )
    expect(decorativeLayers).toEqual(["none", "none"])
  }
  const sidebarGlow = () =>
    sidebar.evaluate((element) => {
      const arc = getComputedStyle(element, "::before")
      return {
        image: arc.backgroundImage,
        mask: arc.maskImage,
        pointerEvents: arc.pointerEvents,
      }
    })
  const initialGlow = await sidebarGlow()
  expect(initialGlow).toMatchObject({
    image: expect.stringMatching(/^radial-gradient\(/),
    mask: expect.stringMatching(/^radial-gradient\(/),
    pointerEvents: "none",
  })
  await expect
    .poll(async () => (await sidebarGlow()).mask)
    .not.toBe(initialGlow.mask)
  await expect(
    page
      .getByRole("group", { name: "Waitlist signups period" })
      .getByRole("link", { name: "Daily" })
  ).toHaveCSS("background-color", "rgb(208, 251, 136)")

  expect((await sidebar.boundingBox())!.width).toBe(250)
  const metricsTop = (await page
    .locator(".overview-metrics-waitlist")
    .boundingBox())!.y
  for (const [selector, targetY, targetHeight] of [
    [".overview-metrics-waitlist", 0, 148],
    [".overview-trend", 173, 253],
    [".overview-recent", 451, 332],
  ] as const) {
    const box = (await page.locator(selector).first().boundingBox())!
    expect(
      Math.abs(box.y - metricsTop - targetY),
      selector + " top"
    ).toBeLessThanOrEqual(5)
    expect(
      Math.abs(box.height - targetHeight),
      selector + " height"
    ).toBeLessThanOrEqual(5)
  }
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(
    1014
  )

  await expect(navigation.getByRole("link")).toHaveText([
    "Overview",
    "Waitlist",
    "Users",
    "Admins",
  ])
  const positions = await navigation
    .getByRole("link")
    .evaluateAll((links) =>
      links.map((link) => link.getBoundingClientRect().top)
    )
  expect(positions).toEqual([...new Set(positions)].sort((a, b) => a - b))
  for (const breakpoint of breakpoints) {
    for (const width of [breakpoint - 1, breakpoint, breakpoint + 1]) {
      await page.setViewportSize({ width, height: 900 })
      await expect(sidebar).toBeInViewport()
      await expect(navigation).toBeVisible()
      await expect(
        sidebar.getByRole("button", { name: "Sign Out" })
      ).toBeVisible()
      await expect(toggle).toBeInViewport()
      await expectToolbarAlignment()
      await expect(sidebar).toHaveCSS("width", width < 1024 ? "80px" : "250px")
      const sidebarBox = (await sidebar.boundingBox())!
      const toggleBox = (await toggle.boundingBox())!
      expect(sidebarBox.x).toBe(0)
      expect(sidebarBox.y).toBe(0)
      expect(toggleBox.x).toBeGreaterThanOrEqual(
        sidebarBox.x + sidebarBox.width
      )
      expect(toggleBox.y).toBeLessThan(40)
      expect(
        (await heading.boundingBox())!.y - (toggleBox.y + toggleBox.height),
        `Heading clearance at ${width}px`
      ).toBeGreaterThanOrEqual(40)
      const responsiveGlow = (await headerGlow.boundingBox())!
      const responsiveContent = (await overviewContent.boundingBox())!
      expect(responsiveGlow.width).toBeCloseTo(
        Math.min(responsiveContent.width * 0.58, 448),
        0
      )
      expect((await main.boundingBox())!.x).toBe(
        sidebarBox.x + sidebarBox.width
      )
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth)
      ).toBe(width)
    }
  }

  const signOut = sidebar.getByRole("button", { name: "Sign Out" })
  const logo = sidebar.getByRole("img", { name: "WeFit" })
  function recordToggleWidths() {
    return toggle.evaluate((button: HTMLButtonElement) => {
      const rail = document.getElementById(
        button.getAttribute("aria-controls")!
      )!
      const widths = [rail.getBoundingClientRect().width]
      return new Promise<number[]>((resolve) => {
        const start = performance.now()
        function sample(now: number) {
          widths.push(rail.getBoundingClientRect().width)
          if (now - start < 350) requestAnimationFrame(sample)
          else resolve(widths)
        }
        button.click()
        requestAnimationFrame(sample)
      })
    })
  }
  for (const width of [1551, 390, 320]) {
    await page.setViewportSize({ width: 1551, height: 900 })
    await expect(toggle).toHaveAttribute("aria-expanded", "true")
    await page.setViewportSize({ width, height: 900 })
    if (width < 1024) {
      await expect(toggle).toHaveAttribute("aria-expanded", "false")
      await expect(sidebar).toHaveCSS("width", "80px")
      await toggle.press("Space")
    }
    await expect(toggle).toHaveAttribute("aria-expanded", "true")
    await expect(toggle.locator("svg")).toHaveClass(/\blucide-panel-left\b/)
    await expect(logo).toHaveAttribute("src", "/signin/wefit-logo.webp")
    await toggle.click()
    await expect(toggle).toHaveAttribute("aria-expanded", "false")
    await expect(toggle.locator("svg")).toHaveClass(/\blucide-panel-left\b/)
    await expect(sidebar).toHaveCSS("width", "80px")
    expect((await sidebarGlow()).mask).toMatch(/^radial-gradient\(/)
    await expect(toggle).toBeInViewport()
    await expect(navigation).toBeInViewport()
    await expectToolbarAlignment()
    const button = (await toggle.boundingBox())!
    expect(
      (await heading.boundingBox())!.y - (button.y + button.height)
    ).toBeGreaterThanOrEqual(40)
    await expect(logo).toHaveAttribute("src", "/wefit-icon.png")
    await expect(logo).toHaveCSS("border-radius", "10px")
    for (const label of ["Overview", "Waitlist", "Users", "Admins"]) {
      const link = navigation.getByRole("link", { name: label })
      await expect(link.locator("svg")).toBeInViewport()
      await expect(link.getByText(label)).toHaveCSS("opacity", "0")
    }
    await expect(signOut.locator("svg")).toBeInViewport()
    await expect(signOut.getByText("Sign Out")).toHaveCSS("opacity", "0")
    expect((await main.boundingBox())!.x).toBe(80)
    expect(
      await main.evaluate(
        (element) => element.scrollWidth - element.clientWidth
      )
    ).toBe(0)

    await toggle.press("Space")
    await expect(toggle).toHaveAttribute("aria-expanded", "true")
    await expect(sidebar).toHaveCSS("width", "250px")
    await expect(logo).toHaveAttribute("src", "/signin/wefit-logo.webp")
    await expect(navigation.getByText("Waitlist")).toHaveCSS("opacity", "1")
    await expect(signOut.getByText("Sign Out")).toHaveCSS("opacity", "1")
  }

  await sidebar.getByRole("button", { name: "Sign Out" }).focus()
  await page.keyboard.press("Tab")
  await expect(main).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect
    .poll(() => main.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0)
  await page.keyboard.press("ArrowDown")
  await expect
    .poll(() => main.evaluate((element) => element.scrollTop))
    .toBeGreaterThan(0)
  expect((await sidebar.boundingBox())!.x).toBe(0)
  expect((await sidebar.boundingBox())!.y).toBe(0)
  await expect(toggle).toBeInViewport()

  await page.setViewportSize({ width: 1024, height: 900 })
  await page.emulateMedia({ reducedMotion: "no-preference" })
  await page.reload()
  await expect(heading).toBeVisible()
  const closing = await recordToggleWidths()
  expect(closing[0]).toBe(250)
  expect(closing.at(-1)).toBe(80)
  expect(closing.some((width) => width > 80 && width < 250)).toBe(true)
  const collapsedGlow = await sidebarGlow()
  await expect
    .poll(async () => (await sidebarGlow()).mask)
    .not.toBe(collapsedGlow.mask)
  const opening = await recordToggleWidths()
  expect(opening[0]).toBe(80)
  expect(opening.at(-1)).toBe(250)
  expect(opening.some((width) => width > 80 && width < 250)).toBe(true)

  await page.emulateMedia({ reducedMotion: "reduce" })
  const restingMask = /^radial-gradient\((?:ellipse )?194% 46% at -101% 83%/
  await expect.poll(async () => (await sidebarGlow()).mask).toMatch(restingMask)
  const restingHeaderMask =
    /^radial-gradient\((?:ellipse )?71% 141\.5% at 66\.5% -91%/
  await expect
    .poll(async () => (await headerGlowLayers()).maskImage)
    .toMatch(restingHeaderMask)
  expect(new Set(await recordToggleWidths())).toEqual(new Set([250, 80]))
  expect(new Set(await recordToggleWidths())).toEqual(new Set([80, 250]))
  await page.reload()
  await expect(heading).toBeVisible()
  expect(new Set(await recordToggleWidths())).toEqual(new Set([250, 80]))
  expect((await sidebarGlow()).mask).toMatch(restingMask)
})

test("Waitlist shares the Overview heading gap and opens an entry over a stable table", async ({
  page,
  baseURL,
}) => {
  const session = process.env.PLAYWRIGHT_WAITLIST_SESSION
  test.skip(!session, "Requires a verified staff session and Waitlist fixture")

  await page.context().addCookies([
    {
      name: "__Host-wefit_admin",
      value: session!,
      domain: new URL(baseURL!).hostname,
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ])
  await page.setViewportSize({ width: 1663, height: 945 })
  async function headingGap() {
    const toggle = await page
      .getByRole("button", { name: "Toggle sidebar" })
      .boundingBox()
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox()
    return heading!.y - (toggle!.y + toggle!.height)
  }

  await page.goto("/")
  await expect(page.locator('[data-slot="pulse-divider"]')).toHaveCount(0)
  const headerGlow = page.locator('[data-slot="overview-header-glow"]')
  const overviewGlow = await headerGlow.boundingBox()
  expect(overviewGlow).not.toBeNull()
  const overviewGap = await headingGap()
  await page.goto("/profile")
  expect(await headerGlow.boundingBox()).toEqual(overviewGlow)
  await page.goto("/waitlists")
  expect(await headerGlow.boundingBox()).toEqual(overviewGlow)
  await expect(
    page.getByRole("button", { name: "Account menu" })
  ).not.toContainText("Super Admin")
  await expect(page.locator('[data-slot="pulse-divider"]')).toHaveCount(0)
  expect(await headingGap()).toBeCloseTo(overviewGap, 0)

  const find = page.getByRole("button", { name: "Find", exact: true })
  const coral = "rgb(255, 107, 74)"
  await find.hover()
  await expect(find).toHaveCSS("background-color", coral)

  const table = page.locator('table[aria-label="Waitlist entries"]')
  const before = await table.boundingBox()
  const open = table.getByRole("button", { name: /^View / }).first()
  await open.press("Enter")
  const entry = page.getByRole("dialog", { name: "Waitlist entry" })
  await expect(entry).toBeVisible()
  await expect(entry.getByText(/^\+[1-9]\d{7,14}$/)).toBeVisible()
  await expect(entry.getByText("Entry ID")).toBeVisible()
  const admit = entry.getByRole("button", { name: "Mark as joined" })
  await expect(entry.getByRole("button", { name: "Edit details" })).toHaveCount(
    0
  )
  const remove = entry.getByRole("button", { name: "Delete", exact: true })
  await expect(remove).toBeVisible()
  await expect(remove).toHaveCSS("text-decoration-line", "none")
  await admit.hover()
  await expect(admit).toHaveCSS("background-color", coral)
  await page.mouse.move(0, 0)
  await entry.getByRole("button", { name: "Close waitlist entry" }).focus()
  await page.keyboard.press("Tab")
  await expect(admit).toBeFocused()
  await expect(admit).toHaveCSS("background-color", coral)

  expect(await table.boundingBox()).toEqual(before)

  await page.keyboard.press("Escape")
  await expect(entry).toBeHidden()
  await expect(open).toBeFocused()
  expect(await table.boundingBox()).toEqual(before)
})

test("Waitlist signup timestamps fit their column across breakpoints", async ({
  page,
  baseURL,
}) => {
  const session = process.env.PLAYWRIGHT_WAITLIST_SESSION
  test.skip(!session, "Requires a verified staff session and Waitlist fixture")

  await page.context().addCookies([
    {
      name: "__Host-wefit_admin",
      value: session!,
      domain: new URL(baseURL!).hostname,
      path: "/",
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    },
  ])
  await page.goto("/waitlists")

  const table = page.getByRole("table", { name: "Waitlist entries" })
  const signedUpCells = table.locator("tr > :nth-child(4)")
  await expect(signedUpCells.nth(1)).toContainText(/\d{1,2}:\d{2} [ap]m/)
  await page.evaluate(() => document.fonts.ready)
  for (const width of [320, 390, 768, 1024, 1439, 1440, 1663]) {
    await page.setViewportSize({ width, height: 945 })
    const overflowingDates = await signedUpCells.evaluateAll(
      (cells) =>
        cells.filter((cell) => {
          const contents = document.createRange()
          contents.selectNodeContents(cell)
          return (
            contents.getBoundingClientRect().right >
            cell.getBoundingClientRect().right + 0.5
          )
        }).length
    )
    expect(overflowingDates, `Signed up column at ${width}px`).toBe(0)
  }
})
