import assert from "node:assert/strict"
import { test } from "node:test"
import { gsap } from "gsap"

import {
  getHomeHash,
  jumpToHomeSection,
  navigateFromHomeMenu,
  scrollToHomeSection,
  subscribeToHomeHash,
} from "../lib/scroll-to-home-section"

const hash = "#faqs"
const scenarios = [
  { label: "new section", animate: true, push: true },
  { label: "same section", currentHash: hash, animate: true },
  { label: "missing section", missing: true },
  { label: "reduced motion", reduceMotion: true, push: true },
  { label: "instant link", instant: true, push: true },
]

for (const scenario of scenarios) {
  test(`section scrolling handles a ${scenario.label}`, (t) => {
    const preventDefault = t.mock.fn()
    const focus = t.mock.fn()
    const scrollIntoView = t.mock.fn()
    const pushState = t.mock.fn()
    const dispatchEvent = t.mock.fn()
    const tween = t.mock.method(gsap, "to", () => undefined)
    const section = { focus, scrollIntoView }
    const browser = {
      location: { hash: scenario.currentHash ?? "" },
      history: { pushState },
      dispatchEvent,
      matchMedia: () => ({ matches: scenario.reduceMotion ?? false }),
    }
    const getElementById = t.mock.fn(() => (scenario.missing ? null : section))

    Object.defineProperties(globalThis, {
      window: { value: browser, configurable: true },
      document: { value: { getElementById }, configurable: true },
    })
    t.after(() => {
      Reflect.deleteProperty(globalThis, "window")
      Reflect.deleteProperty(globalThis, "document")
    })

    const navigate = scenario.instant ? jumpToHomeSection : scrollToHomeSection
    if (scenario.push) {
      const closeMenu = t.mock.fn(() => {
        assert.equal(getElementById.mock.callCount(), 0)
      })
      navigateFromHomeMenu(closeMenu, navigate, hash, { preventDefault })
      assert.equal(closeMenu.mock.callCount(), 1)
    } else {
      navigate(hash, { preventDefault })
    }

    assert.deepEqual(getElementById.mock.calls[0]?.arguments, ["faqs"])
    assert.equal(preventDefault.mock.callCount(), scenario.missing ? 0 : 1)
    assert.equal(focus.mock.callCount(), scenario.missing ? 0 : 1)
    assert.equal(
      scrollIntoView.mock.callCount(),
      scenario.instant || scenario.reduceMotion ? 1 : 0
    )
    assert.equal(tween.mock.callCount(), scenario.animate ? 1 : 0)
    assert.equal(pushState.mock.callCount(), scenario.push ? 1 : 0)
    assert.equal(dispatchEvent.mock.callCount(), scenario.push ? 1 : 0)
    if (scenario.animate) {
      assert.deepEqual(focus.mock.calls[0]?.arguments, [
        { preventScroll: true },
      ])
      assert.deepEqual(tween.mock.calls[0]?.arguments, [
        browser,
        {
          scrollTo: { y: section, autoKill: true },
          duration: 0.5,
          ease: "power2.out",
          overwrite: "auto",
        },
      ])
    }
    if (scenario.push) {
      assert.deepEqual(pushState.mock.calls[0]?.arguments, [null, "", hash])
    }
  })
}

test("the current fragment subscription handles both browser and Home navigation", (t) => {
  const browser = Object.assign(new EventTarget(), {
    location: { hash: "#how-it-works" },
  })
  Object.defineProperty(globalThis, "window", {
    value: browser,
    configurable: true,
  })
  t.after(() => {
    Reflect.deleteProperty(globalThis, "window")
  })

  const changes = t.mock.fn()
  const unsubscribe = subscribeToHomeHash(changes)
  assert.equal(getHomeHash(), "#how-it-works")
  for (const type of ["hashchange", "popstate", "wefit:home-hash-change"]) {
    browser.dispatchEvent(new Event(type))
  }
  assert.equal(changes.mock.callCount(), 3)

  unsubscribe()
  browser.dispatchEvent(new Event("hashchange"))
  assert.equal(changes.mock.callCount(), 3)
})
