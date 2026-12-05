import { expect, test } from "@playwright/test"

const mailbox = process.env.WEFIT_TEST_WAITLIST_MAILBOX

test("a browser can verify email, join once and open the WhatsApp handoff", async ({
  page,
  request,
  baseURL,
}, testInfo) => {
  test.skip(!mailbox, "Run with the loopback FastAPI waitlist harness.")
  for (const address of [baseURL, mailbox]) {
    const url = URL.parse(address ?? "")
    expect(["localhost", "127.0.0.1", "[::1]"]).toContain(url?.hostname)
  }
  const address = `person-${testInfo.workerIndex}-${Date.now()}@example.com`
  const phone = `+234803${String(Date.now()).slice(-7)}`
  const notifications = page.getByRole("region", { name: "Notifications" })
  const main = page.getByRole("main")

  async function verifyEmail() {
    await page.goto("/waitlist")
    await page.getByRole("textbox", { name: "Email address" }).fill(address)
    await expect(
      page.getByRole("textbox", { name: "WhatsApp number" })
    ).toHaveCount(0)
    await expect(
      page.getByRole("link", { name: "Send WhatsApp request" })
    ).toHaveCount(0)
    await page
      .getByRole("button", { name: "Join Waitlist", exact: true })
      .click()
    const code = page.getByRole("textbox", { name: "Verification code" })
    await expect(code).toBeFocused()
    const latest = await request.get(
      `${mailbox}?email=${encodeURIComponent(address)}`
    )
    expect(latest.ok()).toBe(true)
    const { code: otp } = await latest.json()
    await code.fill(otp === "123456" ? "654321" : "123456")
    await page.getByRole("button", { name: "Verify", exact: true }).click()
    await expect(notifications.getByText(/incorrect or expired/)).toBeVisible()
    await expect(main.getByText(/incorrect or expired/)).toHaveCount(0)
    await code.fill(otp)
    await page.getByRole("button", { name: "Verify", exact: true }).click()
    await expect(
      page.getByRole("textbox", { name: "WhatsApp number" })
    ).toBeFocused()
  }

  async function submitDetails() {
    await page.getByRole("textbox", { name: "WhatsApp number" }).fill(phone)
    await page.getByRole("textbox", { name: "Full name" }).fill("Ada Okafor")
    await page
      .getByRole("textbox", { name: "Wellness goal" })
      .fill("Walk every morning.")
    await page.getByRole("button", { name: "Complete", exact: true }).click()
  }

  await verifyEmail()
  let committedId: string | undefined
  await page.route(
    "**/api/waitlist",
    async (route) => {
      const committed = await route.fetch()
      expect(committed.status()).toBe(201)
      const receipt = await committed.json()
      committedId = receipt.id
      await route.abort("connectionreset")
    },
    { times: 1 }
  )

  await submitDetails()
  const unavailable = "We couldn’t complete your request. Please try again."
  await expect(
    notifications.getByText(unavailable, { exact: true })
  ).toBeVisible()
  await expect(main.getByText(unavailable, { exact: true })).toHaveCount(0)
  await expect(
    page.getByRole("link", { name: "Send WhatsApp request" })
  ).toHaveCount(0)

  const replay = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/waitlist") &&
      response.request().method() === "POST"
  )
  await page.getByRole("button", { name: "Complete", exact: true }).click()
  const recovered = await replay
  expect(committedId).toEqual(expect.any(String))
  expect(recovered.status()).toBe(201)
  expect((await recovered.json()).id).toBe(committedId)
  const joined = "You’re on the WeFit waitlist."
  await expect(notifications.getByText(joined, { exact: true })).toBeVisible()
  await expect(
    main.getByRole("heading", { name: "You’re on the WeFit waitlist!" })
  ).toBeVisible()
  await expect(
    main.getByText(/Send us the WhatsApp message so we can add you/)
  ).toBeVisible()
  const handoff = page.getByRole("link", { name: "Send WhatsApp request" })
  await expect(handoff).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/)
  await handoff.hover()
  await expect(handoff).toHaveCSS("text-decoration-line", "none")
  await expect(handoff).toHaveCSS("background-color", "rgb(255, 107, 74)")
  const url = new URL((await handoff.getAttribute("href"))!)
  expect(url.searchParams.get("text")).toBe(
    "Hello, I'm Ada Okafor. Please add me to the WeFit waitlist group."
  )

  await page.route("https://wa.me/**", (route) =>
    route.fulfill({ status: 200, body: "WhatsApp handoff" })
  )
  await handoff.click()
  await expect(page).toHaveURL(url.toString())

  await verifyEmail()
  await submitDetails()
  const duplicate = "Congratulations, you are already in the waitlist"
  await expect(
    notifications.getByText(duplicate, { exact: true })
  ).toBeVisible()
  await expect(main.getByText(duplicate, { exact: true })).toHaveCount(0)
  await expect(
    main.getByRole("heading", { name: "You’re on the WeFit waitlist!" })
  ).toHaveCount(0)
  await expect(handoff).toHaveCount(0)
})
