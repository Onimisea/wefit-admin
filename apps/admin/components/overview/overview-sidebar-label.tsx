"use client"

import { motion } from "framer-motion"
import type { ReactNode } from "react"

import { Text } from "./overview-aria"

const MotionText = motion.create(Text)

export function OverviewSidebarLabel({ children }: { children: ReactNode }) {
  return (
    <MotionText
      className="shrink-0 whitespace-nowrap"
      variants={{ expanded: { opacity: 1 }, collapsed: { opacity: 0 } }}
    >
      {children}
    </MotionText>
  )
}
