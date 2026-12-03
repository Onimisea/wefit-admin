"use client"

import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { motion } from "framer-motion"
import Link, { type LinkProps } from "next/link"
import type { ReactNode } from "react"

import {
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
        "focus-visible:wefit-focus! h-auto min-h-12 rounded-full px-5 text-xs font-bold transition-none md:text-sm xl:text-base",
        className
      )}
    >
      {children}
    </MotionLink>
  )
}
