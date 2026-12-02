import { gsap } from "gsap"
import { ScrollToPlugin } from "gsap/ScrollToPlugin"
import { flushSync } from "react-dom"

gsap.registerPlugin(ScrollToPlugin)

const homeHashChange = "wefit:home-hash-change"
const hashEvents = ["hashchange", "popstate", homeHashChange]

export function getHomeHash() {
  return window.location.hash
}

export function getServerHomeHash() {
  return ""
}

export function subscribeToHomeHash(onChange: () => void) {
  for (const event of hashEvents) window.addEventListener(event, onChange)
  return () => {
    for (const event of hashEvents) window.removeEventListener(event, onChange)
  }
}

type NavigateEvent = { preventDefault: () => void }

function navigateToHomeSection(
  hash: string,
  event: NavigateEvent,
  smooth: boolean
) {
  const section = document.getElementById(hash.slice(1))
  if (!section) return

  event.preventDefault()
  if (window.location.hash !== hash) {
    window.history.pushState(null, "", hash)
    window.dispatchEvent(new Event(homeHashChange))
  }

  section.focus({ preventScroll: true })
  if (
    !smooth ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    section.scrollIntoView()
    return
  }

  gsap.to(window, {
    scrollTo: { y: section, autoKill: true },
    duration: 0.5,
    ease: "power2.out",
    overwrite: "auto",
  })
}

export function scrollToHomeSection(hash: string, event: NavigateEvent) {
  navigateToHomeSection(hash, event, true)
}

export function jumpToHomeSection(hash: string, event: NavigateEvent) {
  navigateToHomeSection(hash, event, false)
}

export function navigateFromHomeMenu(
  closeMenu: () => void,
  navigate: typeof scrollToHomeSection,
  ...navigation: Parameters<typeof scrollToHomeSection>
) {
  flushSync(closeMenu)
  navigate(...navigation)
}
