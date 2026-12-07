"use client"

import { Button } from "@workspace/ui/components/button"
import {
  pillActionClassName,
  textActionColors,
  useInteractionMotion,
} from "@workspace/ui/lib/interaction-motion"
import { cn } from "@workspace/ui/lib/utils"
import { motion } from "framer-motion"
import type { ComponentProps } from "react"

const MotionButton = motion.create(Button)

export const pillFieldClassName =
  "mobile-xl:flex-row mobile-xl:rounded-full items-center gap-1 rounded-[1.75rem] border border-wefit-coral bg-wefit-forest/35 p-1 has-[:placeholder-shown]:border-wefit-lime"

export const pillInputClassName =
  "h-12 rounded-full border-0 bg-transparent px-3 text-base [box-shadow:none]! placeholder:text-wefit-text-secondary focus-visible:bg-wefit-white/10 dark:bg-transparent dark:focus-visible:bg-wefit-white/10"

export const pillFieldLabelClassName =
  "tablet-lg:mx-0 mx-auto w-fit! font-bold text-foreground"

export const pillSubmitClassName = cn(
  pillActionClassName,
  "border-0 bg-wefit-lime text-wefit-ink no-underline [box-shadow:none]!",
  "transition-colors duration-240 ease-[cubic-bezier(0.25,0.1,0.35,1)] motion-reduce:transition-none",
  "hover:bg-wefit-coral hover:text-wefit-white focus:bg-wefit-coral focus:text-wefit-white",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-wefit-white active:bg-wefit-coral active:text-wefit-white"
)

export function PillPrimaryAction({
  className,
  type = "button",
  ...props
}: Pick<
  ComponentProps<typeof Button>,
  "className" | "children" | "isDisabled" | "isPending" | "onPress" | "type"
>) {
  return (
    <Button
      {...props}
      type={type}
      className={cn(pillSubmitClassName, className)}
    />
  )
}

export function PillFormSubmit(
  props: Omit<ComponentProps<typeof PillPrimaryAction>, "onPress" | "type">
) {
  return <PillPrimaryAction {...props} type="submit" />
}

export function PillFormTextAction({
  className,
  ...props
}: Pick<
  ComponentProps<typeof Button>,
  | "aria-controls"
  | "aria-expanded"
  | "children"
  | "className"
  | "isDisabled"
  | "isPending"
  | "onPress"
>) {
  const actionMotion = useInteractionMotion(textActionColors)
  return (
    <MotionButton
      {...actionMotion}
      type="button"
      {...props}
      variant="ghost"
      className={cn("min-h-11 rounded-full px-4", className)}
    />
  )
}
