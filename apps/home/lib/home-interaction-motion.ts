import type { SheetAnimation } from "@workspace/ui/components/sheet"
import {
  useReducedMotion,
  type AnimationDefinition,
  type Target,
  type Variants,
} from "framer-motion"
import { useState } from "react"

export const earlyAccessButtonClassName =
  "h-auto min-h-12 rounded-full px-5 text-xs font-bold transition-none md:text-sm xl:text-base"

export const earlyAccessColors = {
  rest: {
    backgroundColor: "var(--color-wefit-lime)",
    color: "var(--color-wefit-ink)",
  },
  active: {
    backgroundColor: "var(--color-wefit-coral)",
    color: "var(--color-wefit-white)",
  },
}

export const homeMenuToggleColors = {
  rest: { backgroundColor: "transparent", color: "var(--color-wefit-lime)" },
  active: { backgroundColor: "transparent", color: "var(--color-wefit-coral)" },
}

export function homeNavigationLinkAppearance(isCurrent: boolean) {
  return {
    ariaCurrent: isCurrent ? ("location" as const) : undefined,
    colors: {
      rest: {
        color: isCurrent
          ? "var(--color-wefit-lime)"
          : "var(--color-wefit-white)",
      },
      active: { color: "var(--color-wefit-lime)" },
    },
  }
}

export function homeInteractionDuration(reducedMotion: boolean | null) {
  return reducedMotion ? 0 : 0.24
}

export function changeHomeMenuState(
  setState: (state: SheetAnimation) => void,
  isOpen: boolean
) {
  setState(isOpen ? "open" : "closing")
}

export function completeHomeMenuAnimation(
  closeMenu: () => void,
  animation: AnimationDefinition
) {
  if (animation === "closing") closeMenu()
}

export function homeMenuItemMotion(reducedMotion: boolean | null) {
  return {
    closed: { opacity: 0, x: 12 },
    open: {
      opacity: 1,
      x: 0,
      transition: {
        duration: homeInteractionDuration(reducedMotion),
        ease: [0.25, 0.1, 0.35, 1],
      },
    },
    closing: { opacity: 1, x: 0 },
  } satisfies Variants
}

export function useHomeInteractionMotion(states: {
  rest: Target
  active: Target
}) {
  const duration = homeInteractionDuration(useReducedMotion())
  const [focus, setFocus] = useState<"rest" | "active">("rest")

  return {
    initial: false as const,
    animate: focus,
    whileHover: "active",
    onFocus: setFocus.bind(null, "active"),
    onBlur: setFocus.bind(null, "rest"),
    variants: {
      rest: {
        ...states.rest,
        transition: { duration, ease: [0.65, 0, 0.75, 0.9] },
      },
      active: {
        ...states.active,
        transition: { duration, ease: [0.25, 0.1, 0.35, 1] },
      },
    } satisfies Variants,
  }
}
