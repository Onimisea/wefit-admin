"use client"

import { gsap } from "gsap"
import { useEffect, useRef } from "react"

export function useGlowRipple() {
  const glow = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const ripple = gsap.matchMedia()
    ripple.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.to(glow.current, {
        keyframes: {
          "--glow-height-offset": ["0%", "7%", "2%", "-6%", "0%"],
          "--glow-center-offset": ["0%", "3%", "-2%", "-3%", "0%"],
          easeEach: "sine.inOut",
        },
        duration: 5.2,
        ease: "none",
        repeat: -1,
      })
    })
    return () => ripple.revert()
  }, [])

  return glow
}
