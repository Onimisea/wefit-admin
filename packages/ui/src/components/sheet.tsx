"use client"

import { useMediaPreference } from "@workspace/ui/hooks/use-media-preference"
import { cn } from "cn"
import { motion, stagger, type MotionProps, type Variants } from "framer-motion"
import type { ComponentProps, ReactNode } from "react"
import { Dialog, Modal, ModalOverlay } from "react-aria-components"

export {
  DialogClose as SheetClose,
  DialogTitle as SheetTitle,
  DialogTrigger as SheetTrigger,
} from "@workspace/ui/components/dialog"

const MotionOverlay = motion.create(ModalOverlay)
const MotionPanel = motion.create(Modal)

export type SheetAnimation = "closed" | "open" | "closing"

export function sheetMotion(reducedMotion: boolean | null) {
  const enter = reducedMotion ? 0 : 0.32
  const exit = reducedMotion ? 0 : 0.24

  return {
    initial: reducedMotion ? (false as const) : "closed",
    overlay: {
      closed: { opacity: 0 },
      open: { opacity: 1, transition: { duration: enter } },
      closing: { opacity: 0, transition: { duration: exit } },
    } satisfies Variants,
    panel: {
      closed: { x: "100%" },
      open: {
        x: 0,
        transition: {
          duration: enter,
          ease: [0.25, 0.1, 0.35, 1],
          // Items start once the panel has finished sliding in.
          delayChildren: stagger(reducedMotion ? 0 : 0.045, {
            startDelay: enter,
            ease: "easeOut",
          }),
        },
      },
      closing: {
        x: "100%",
        transition: { duration: exit, ease: [0.65, 0, 0.75, 0.9] },
      },
    } satisfies Variants,
  }
}

export function SheetContent({
  animation,
  className,
  overlayClassName,
  panelClassName,
  children,
  onAnimationComplete,
  onOpenChange,
  isOpen,
  dialogId,
}: {
  animation: SheetAnimation
  className?: string
  overlayClassName?: string
  panelClassName?: string
  children: ReactNode
  onAnimationComplete?: MotionProps["onAnimationComplete"]
  onOpenChange?: (open: boolean) => void
  isOpen?: boolean
  dialogId?: string
}) {
  const reducedMotion = useMediaPreference("(prefers-reduced-motion: reduce)")
  const { initial, overlay, panel } = sheetMotion(reducedMotion)
  if (animation === "closed") return null

  return (
    <MotionOverlay
      isDismissable
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isExiting={animation === "closing"}
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 overflow-hidden bg-wefit-scrim",
        overlayClassName
      )}
      initial={initial}
      animate={animation}
      variants={overlay}
      onAnimationComplete={onAnimationComplete}
    >
      <MotionPanel
        data-slot="sheet-content"
        className={cn(
          "fixed inset-y-0 right-0 h-dvh w-4/5 max-w-sm shadow-lg",
          panelClassName
        )}
        variants={panel}
      >
        <Dialog
          id={dialogId}
          data-slot="sheet"
          className={cn(
            "h-full overflow-y-auto overscroll-contain bg-popover p-5 text-popover-foreground outline-none",
            className
          )}
        >
          {children}
        </Dialog>
      </MotionPanel>
    </MotionOverlay>
  )
}

export function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-4", className)}
      {...props}
    />
  )
}
