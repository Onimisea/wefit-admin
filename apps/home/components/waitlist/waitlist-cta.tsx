"use client"

import { pillSubmitClassName } from "@workspace/ui/components/pill-form-controls"
import { buttonVariants } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { motion } from "framer-motion"
import Link from "next/link"
import type { ReactNode } from "react"

import {
  earlyAccessColors,
  useHomeInteractionMotion,
} from "@/lib/home-interaction-motion"

const MotionLink = motion.create(Link)

export {
  PillFormSubmit as WaitlistCTA,
  PillFormTextAction as WaitlistTextAction,
} from "@workspace/ui/components/pill-form-controls"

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
      className={cn(buttonVariants(), pillSubmitClassName)}
    >
      {children}
    </MotionLink>
  )
}
