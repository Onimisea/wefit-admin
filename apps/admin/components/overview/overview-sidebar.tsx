"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { useMediaPreference } from "@workspace/ui/hooks/use-media-preference"
import { interactionDuration } from "@workspace/ui/lib/interaction-motion"
import { cn } from "@workspace/ui/lib/utils"
import { MotionConfig, motion } from "framer-motion"
import { PanelLeft } from "lucide-react"
import Image from "next/image"
import { useState, type ReactNode } from "react"

import { Group } from "./overview-aria"
import { SignOutButton } from "./signout-button"
import { useGlowRipple } from "./use-glow-ripple"

const MotionSidebar = motion.create(Card)
const MotionLogo = motion.create(Group)

export function OverviewSidebar({
  children,
  compactOnMobile = false,
}: {
  children: ReactNode
  compactOnMobile?: boolean
}) {
  const sidebar = useGlowRipple()
  const compactWidth = useMediaPreference("(width < 48rem)")
  const reducedMotion = useMediaPreference("(prefers-reduced-motion: reduce)")
  const [expandedOverride, setExpandedOverride] = useState<boolean>()
  const expanded = expandedOverride ?? !(compactOnMobile && compactWidth)
  const duration = interactionDuration(reducedMotion)

  return (
    <MotionConfig transition={{ duration, ease: [0.25, 0.1, 0.35, 1] }}>
      <MotionSidebar
        ref={sidebar}
        id="overview-sidebar"
        role="complementary"
        aria-label="Admin sidebar"
        initial={false}
        animate={expanded ? "expanded" : "collapsed"}
        variants={{
          expanded: { width: compactOnMobile ? 230 : 250 },
          collapsed: { width: 80 },
        }}
        className={cn(
          "@container relative isolate z-10 w-[250px] shrink-0 rounded-none border-r border-(--overview-line) p-0 shadow-none ring-0",
          "bg-[radial-gradient(ellipse_at_92%_42%,#0e8d5538,transparent_53%),radial-gradient(ellipse_at_7%_76%,#1478683d,transparent_40%),linear-gradient(150deg,#052b22,#031e1b_70%)]",
          "before:pointer-events-none before:absolute before:inset-0 before:-z-10",
          "before:bg-[radial-gradient(ellipse_105%_19%_at_72%_55%,#62e492b3,#20a75e8f_24%,#06684255_48%,transparent)]",
          "before:[mask-image:radial-gradient(ellipse_194%_calc(46%_+_var(--glow-height-offset,0%))_at_-101%_calc(83%_+_var(--glow-center-offset,0%)),transparent_90%,#0002_96%,#0004_99.4%,#000b_100%,#0005_101.1%,#0003_105%,#0001_113%,transparent_121%)]",
          compactOnMobile && "w-[230px]",
          compactOnMobile && expandedOverride === undefined && "max-md:max-w-20"
        )}
      >
        <Button
          aria-label="Toggle sidebar"
          aria-controls="overview-sidebar"
          aria-expanded={expanded}
          onPress={() => setExpandedOverride(!expanded)}
          size="icon"
          variant="ghost"
          className="focus-visible:wefit-focus! absolute top-3 left-[calc(100%+4px)] z-10 size-11 transition-none xl:top-4 xl:left-[calc(100%+12px)]"
        >
          <PanelLeft aria-hidden="true" className="size-5" />
        </Button>
        <Group
          className={cn(
            "flex min-h-0 flex-1 flex-col gap-[2.1rem] overflow-x-hidden overflow-y-auto px-[0.9rem] pt-4 pb-[2.875rem]",
            compactOnMobile && "gap-5 pb-[3.55rem]"
          )}
        >
          <Group className="relative h-[5.7rem] shrink-0">
            <MotionLogo
              aria-hidden={!expanded}
              className="absolute inset-0 flex items-center justify-center"
              variants={{ expanded: { opacity: 1 }, collapsed: { opacity: 0 } }}
            >
              <Image
                src="/signin/wefit-logo.webp"
                alt="WeFit"
                width={450}
                height={267}
                className="h-auto w-[9.6rem] shrink-0"
                unoptimized
              />
            </MotionLogo>
            <MotionLogo
              aria-hidden={expanded}
              className="absolute inset-0 flex items-center justify-center"
              variants={{ expanded: { opacity: 0 }, collapsed: { opacity: 1 } }}
            >
              <Image
                src="/wefit-icon.png"
                alt="WeFit"
                width={40}
                height={40}
                className="size-10 shrink-0 rounded-[10px]"
                unoptimized
              />
            </MotionLogo>
          </Group>
          {children}
          <SignOutButton />
        </Group>
      </MotionSidebar>
    </MotionConfig>
  )
}
