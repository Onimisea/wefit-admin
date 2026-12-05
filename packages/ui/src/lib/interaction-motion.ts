import { useReducedMotion, type Target, type Variants } from "framer-motion"
import { useState } from "react"

export const pillActionClassName =
  "h-auto min-h-12 rounded-full px-5 text-xs font-bold transition-none md:text-sm xl:text-base"

export const primaryActionColors = {
  rest: {
    backgroundColor: "var(--color-wefit-lime)",
    color: "var(--color-wefit-ink)",
  },
  active: {
    backgroundColor: "var(--color-wefit-coral)",
    color: "var(--color-wefit-white)",
  },
}

export const textActionColors = {
  rest: { backgroundColor: "transparent", color: "var(--color-wefit-lime)" },
  active: { backgroundColor: "transparent", color: "var(--color-wefit-coral)" },
}

export function interactionDuration(reducedMotion: boolean | null) {
  return reducedMotion ? 0 : 0.24
}

export function useInteractionMotion(states: { rest: Target; active: Target }) {
  const duration = interactionDuration(useReducedMotion())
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
