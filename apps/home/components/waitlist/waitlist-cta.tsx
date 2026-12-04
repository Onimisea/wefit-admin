"use client"

import { Button } from "@workspace/ui/components/button"
import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { motion } from "framer-motion"
import Link from "next/link"
import type { ComponentProps, ReactNode } from "react"

import {
  earlyAccessButtonClassName,
  earlyAccessColors,
  homeMenuToggleColors,
  useHomeInteractionMotion,
} from "@/lib/home-interaction-motion"

const MotionButton = motion.create(Button)
const MotionLink = motion.create(Link)

const ctaClassName = cn(
  earlyAccessButtonClassName,
  "border-0 no-underline [box-shadow:none]!"
)

export function WaitlistCTA({
  className,
  ...props
}: Pick<
  ComponentProps<typeof Button>,
  "className" | "children" | "isDisabled" | "isPending"
>) {
  const ctaMotion = useHomeInteractionMotion(earlyAccessColors)
  return (
    <MotionButton
      {...ctaMotion}
      {...props}
      type="submit"
      className={cn(ctaClassName, className)}
    />
  )
}

export function WaitlistTextAction(
  props: Pick<
    ComponentProps<typeof Button>,
    "children" | "isDisabled" | "isPending" | "onPress"
  >
) {
  const actionMotion = useHomeInteractionMotion(homeMenuToggleColors)
  return (
    <MotionButton
      {...actionMotion}
      {...props}
      type="button"
      variant="ghost"
      className="min-h-11 rounded-full px-4"
    />
  )
}

export function WaitlistLinkCTA({
  href,
  children,
}: {
  href: string
  children: ReactNode
}) {
  const ctaMotion = useHomeInteractionMotion(earlyAccessColors)
  return (
    <MotionLink
      {...ctaMotion}
      href={href}
      prefetch={false}
      rel="noreferrer"
      className={cn(buttonVariants(), ctaClassName)}
    >
      {children}
    </MotionLink>
  )
}
