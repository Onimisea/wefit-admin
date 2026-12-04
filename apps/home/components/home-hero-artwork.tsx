"use client"

import { animate } from "framer-motion"
import { useEffect, useRef } from "react"
import { preload } from "react-dom"

import { homeInteractionDuration } from "@/lib/home-interaction-motion"

export function HomeHeroArtwork() {
  preload("/home/hero.webp", { as: "image", fetchPriority: "high" })
  const artworkRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const artwork = artworkRef.current
    if (!artwork) return

    const rootStyle = getComputedStyle(document.documentElement)
    const breakpoints = ["--breakpoint-lg", "--breakpoint-xl"].map((token) =>
      window.matchMedia(
        `(min-width: ${rootStyle.getPropertyValue(token).trim()})`
      )
    )
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const artworkStyle = getComputedStyle(artwork)
    let targetSize = artworkStyle.backgroundSize
    let wasOverlay = artworkStyle.position === "absolute"
    let resizeAnimation: ReturnType<typeof animate> | undefined

    const resetSize = () => {
      resizeAnimation?.stop()
      artwork.style.removeProperty("background-size")
    }

    const resizeArtwork = () => {
      const fromSize = artwork.style.backgroundSize || targetSize
      resetSize()
      targetSize = artworkStyle.backgroundSize
      const isOverlay = artworkStyle.position === "absolute"
      const shouldAnimate = wasOverlay && isOverlay && !reducedMotion.matches
      wasOverlay = isOverlay

      if (!shouldAnimate || fromSize === targetSize) return

      artwork.style.backgroundSize = fromSize
      resizeAnimation = animate(fromSize, targetSize, {
        duration: homeInteractionDuration(false),
        ease: "easeInOut",
        onUpdate: (size) => {
          artwork.style.backgroundSize = size
        },
        onComplete: () => artwork.style.removeProperty("background-size"),
      })
    }

    for (const breakpoint of breakpoints) {
      breakpoint.addEventListener("change", resizeArtwork)
    }
    reducedMotion.addEventListener("change", resetSize)

    return () => {
      for (const breakpoint of breakpoints) {
        breakpoint.removeEventListener("change", resizeArtwork)
      }
      reducedMotion.removeEventListener("change", resetSize)
      resetSize()
    }
  }, [])

  return (
    <div
      ref={artworkRef}
      className="mt-4 aspect-[1.42] w-full bg-[url('/home/hero.webp')] bg-size-[auto_100%] bg-bottom-right bg-no-repeat lg:absolute lg:inset-0 lg:-z-10 lg:mt-0 lg:aspect-auto lg:bg-size-[auto_84%] xl:bg-size-[auto_94%]"
      aria-hidden="true"
      data-testid="home-hero-artwork"
    />
  )
}
