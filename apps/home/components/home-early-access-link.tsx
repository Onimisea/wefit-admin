"use client"

import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { motion } from "framer-motion"
import Link, { type LinkProps } from "next/link"
import type { ReactNode } from "react"

import {
  earlyAccessButtonClassName,
  earlyAccessColors,
  useHomeInteractionMotion,
} from "@/lib/home-interaction-motion"

const MotionLink = motion.create(Link)

export function HomeEarlyAccessLink({
  children = "Join WeFit Early Access",
  className,
  onNavigate,
}: {
  children?: ReactNode
  className?: string
  onNavigate?: LinkProps["onNavigate"]
}) {
  const ctaMotion = useHomeInteractionMotion(earlyAccessColors)

  return (
    <MotionLink
      {...ctaMotion}
      href="/waitlist"
      onNavigate={onNavigate}
      className={cn(
        buttonVariants(),
        earlyAccessButtonClassName,
        "focus-visible:wefit-focus!",
        className
      )}
    >
      {children}
    </MotionLink>
  )
}
