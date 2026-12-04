import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { mock, test } from "node:test"
import {
  SheetContent,
  SheetFooter,
  sheetMotion,
  type SheetAnimation,
} from "@workspace/ui/components/sheet"
import { renderToStaticMarkup } from "react-dom/server"

import {
  changeHomeMenuState,
  completeHomeMenuAnimation,
  homeInteractionDuration,
  homeMenuItemMotion,
  homeNavigationLinkAppearance,
} from "../lib/home-interaction-motion"
import nextConfig from "../next.config"

// Node exposes the CommonJS wrapper, while Next resolves its component export.
const nextImage = createRequire(import.meta.url)(
  "next/image"
) as typeof import("next/image")
const nextImageModule = {
  cache: false,
  exports: { default: nextImage.default },
}
mock.module("next/image", nextImageModule)

test("every shared library can be resolved from the Home workspace", async () => {
  const [reactIcons, lucide, zustand, gsap, framerMotion] = await Promise.all([
    import("react-icons/hi2"),
    import("lucide-react"),
    import("zustand/vanilla"),
    import("gsap"),
    import("framer-motion"),
  ])
  assert.ok(reactIcons.HiBars3)
  assert.ok(lucide.MenuIcon)
  assert.equal(typeof zustand.createStore, "function")
  assert.equal(typeof gsap.gsap.to, "function")
  assert.equal(typeof framerMotion.motion.create, "function")
})

test("interaction timing allows a 240 ms transition and skips reduced motion", () => {
  assert.equal(homeInteractionDuration(false), 0.24)
  assert.equal(homeInteractionDuration(true), 0)
})

test("the current navigation link gets a location attribute and the Lime text color", () => {
  const current = homeNavigationLinkAppearance(true)
  const inactive = homeNavigationLinkAppearance(false)
  assert.equal(current.ariaCurrent, "location")
  assert.equal(current.colors.rest.color, "var(--color-wefit-lime)")
  assert.equal(inactive.ariaCurrent, undefined)
  assert.equal(inactive.colors.rest.color, "var(--color-wefit-white)")
})

test("the menu stays mounted during its closing animation", (t) => {
  const setState = t.mock.fn<(state: SheetAnimation) => void>()
  const unmount = t.mock.fn()
  changeHomeMenuState(setState, true)
  changeHomeMenuState(setState, false)
  assert.deepEqual(
    setState.mock.calls.map(({ arguments: args }) => args[0]),
    ["open", "closing"]
  )
  completeHomeMenuAnimation(unmount, "open")
  assert.equal(unmount.mock.callCount(), 0)
  completeHomeMenuAnimation(unmount, "closing")
  assert.equal(unmount.mock.callCount(), 1)
})

test("the sheet and its items skip timing and stagger for reduced motion", () => {
  const animated = sheetMotion(false)
  const instant = sheetMotion(true)
  assert.equal(animated.initial, "closed")
  assert.equal(instant.initial, false)
  assert.equal(animated.panel.open.transition.duration, 0.32)
  assert.equal(instant.panel.open.transition.duration, 0)
  assert.equal(instant.panel.closing.transition.duration, 0)
  assert.equal(instant.panel.open.transition.delayChildren(4, 5), 0)
  assert.ok(animated.panel.open.transition.delayChildren(4, 5) > 0)
  assert.equal(homeMenuItemMotion(true).open.transition.duration, 0)
})

test("the menu items wait for the sheet to finish opening, then stagger unevenly", () => {
  const { panel } = sheetMotion(false)
  const { duration, delayChildren } = panel.open.transition
  const delays = [0, 1, 2, 3, 4].map((index) => delayChildren(index, 5))

  assert.ok(delays[0]! >= duration)
  assert.ok(
    delays.every((delay, index) => index === 0 || delay > delays[index - 1]!)
  )
  const gaps = delays.slice(1).map((delay, index) => delay - delays[index]!)
  assert.ok(new Set(gaps.map((gap) => gap.toFixed(4))).size > 1)
})

test("the sheet footer renders its action", () => {
  const html = renderToStaticMarkup(<SheetFooter>Early Access</SheetFooter>)
  assert.match(html, /data-slot="sheet-footer"[^>]*>Early Access</)
})

test("the sheet portal waits for the browser even when open", () => {
  const html = renderToStaticMarkup(
    <SheetContent animation="open">Menu</SheetContent>
  )
  assert.equal(html, "")
})

test("the home header uses standard Tailwind breakpoint prefixes", async () => {
  const { HomeHeader } = await import("../components/home-header")
  const html = renderToStaticMarkup(<HomeHeader />)

  assert.ok(
    !/\b(?:mobile|tablet|desktop)(?:-[a-z-]+)?:/.test(html),
    "Expected the header to use width-based breakpoint prefixes"
  )
})

test("the server-rendered navigation includes its section links and waitlist calls to action", async () => {
  const { default: Page } = await import("../app/page")
  const html = renderToStaticMarkup(<Page />)

  for (const [hash, text] of [
    ["why-wefit", "The Problem"],
    ["chain-reaction", "The Chain Reaction"],
    ["the-shift", "The Shift"],
    ["how-it-works", "How It Works"],
    ["why-people-choose-wefit", "Why Choose WeFit"],
    ["faqs", "FAQs"],
  ]) {
    assert.ok(
      new RegExp(`href="#${hash}"[^>]*>${text}</a>`).test(html),
      `Expected the "${text}" link to target #${hash}`
    )
  }

  assert.match(html, /href="\/waitlist"[^>]*>Early Access<\/a>/)
  assert.match(html, /href="\/waitlist"[^>]*>Join WeFit Early Access<\/a>/)
})

test("the homepage restricts framing and disables MIME sniffing", async () => {
  const rules = await nextConfig.headers?.()
  const headers = rules?.find((rule) => rule.source === "/")?.headers

  assert.ok(headers)
  assert.ok(
    headers.some(
      ({ key, value }) =>
        key === "Content-Security-Policy" &&
        value.includes("frame-ancestors 'self'")
    )
  )
  assert.ok(
    headers.some(
      ({ key, value }) =>
        key === "X-Content-Type-Options" && value === "nosniff"
    )
  )
})

test("the waitlist renders its information sections and only the email preview", async () => {
  const { default: WaitlistPage } = await import("../app/waitlist/page")
  const html = renderToStaticMarkup(<WaitlistPage />)

  for (const target of ["about", "why-wefit", "what-to-expect"]) {
    assert.equal(html.split(`id="${target}"`).length - 1, 1)
  }

  assert.doesNotMatch(html, /<header\b/)
  assert.doesNotMatch(html, /id="faqs"/)
  assert.doesNotMatch(html, /January challenge/i)
  assert.equal(html.split('id="join-waitlist"').length - 1, 1)
  assert.equal((html.match(/<input\b/g) ?? []).length, 1)
  assert.match(html, /<input[^>]*type="email"/)
  assert.doesNotMatch(html, /<form\b/)
  assert.match(html, /Email submissions are unavailable in this preview/)
})

test("the home footer invites visitors to join early access", async () => {
  const { HomeFooter } = await import("../components/home-footer")
  const html = renderToStaticMarkup(<HomeFooter />)

  assert.match(html, /^<footer\b[^>]*aria-labelledby="footer-title"/)
  assert.match(
    html,
    /<h2[^>]*id="footer-title"[^>]*>Bring Your Whole Life Together\.\s*<span[^>]*>Join WeFit Early Access\.<\/span><\/h2>/
  )
  assert.match(html, /href="\/waitlist"[^>]*>Join WeFit Early Access<\/a>/)
})
