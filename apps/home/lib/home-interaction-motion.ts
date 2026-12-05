import type { SheetAnimation } from "@workspace/ui/components/sheet"
import { interactionDuration as homeInteractionDuration } from "@workspace/ui/lib/interaction-motion"
import type { AnimationDefinition, Variants } from "framer-motion"

export { homeInteractionDuration }
export {
  pillActionClassName as earlyAccessButtonClassName,
  primaryActionColors as earlyAccessColors,
  textActionColors as homeMenuToggleColors,
  useInteractionMotion as useHomeInteractionMotion,
} from "@workspace/ui/lib/interaction-motion"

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
