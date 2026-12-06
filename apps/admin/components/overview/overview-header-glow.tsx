"use client"

import { cn } from "@workspace/ui/lib/utils"

import { Group } from "./overview-aria"
import { useGlowRipple } from "./use-glow-ripple"

export function OverviewHeaderGlow({ className }: { className?: string }) {
  const glow = useGlowRipple()

  return (
    <Group
      ref={glow}
      aria-hidden="true"
      data-slot="overview-header-glow"
      className={cn(
        "pointer-events-none absolute top-0 right-0 -z-10 aspect-[2/1] w-[min(58%,28rem)]",
        "before:absolute before:inset-0",
        "before:bg-[linear-gradient(to_right,transparent,#00b66eaf_7%,#16d983c9_14%,#6cb183e0_27%,#d0684e_44%,#a34d3955_54%,#8d403865_66%,#d95744_74%,#ff6b50_84.5%,#de553ca8_92%,transparent)]",
        "before:[mask-image:radial-gradient(ellipse_71%_calc(141.5%_+_var(--glow-height-offset,0%))_at_66.5%_calc(-91%_+_var(--glow-center-offset,0%)),transparent_83%,#0001_90%,#0002_94%,#0004_97.5%,#0007_99.5%,#0009_100%,#0006_100.8%,#0003_104%,#0001_111%,transparent_122%)]",
        "after:absolute after:top-0 after:right-0 after:-z-10 after:aspect-[3/1] after:w-[150%] after:opacity-45",
        "after:[--glow-shift:calc(var(--glow-height-offset,0%)_+_var(--glow-center-offset,0%))]",
        "after:bg-[radial-gradient(ellipse_45%_56%_at_42%_calc(2%_+_var(--glow-shift)),#25b673a6,#25b67373_12%,#25b67351_23%,#25b67336_35%,#25b67322_50%,#25b67312_65%,#25b67307_82%,transparent),radial-gradient(ellipse_20%_25%_at_88.5%_calc(47.5%_+_var(--glow-shift)),#d1553e60,#d1553e4d_30%,#c94c3530_60%,#963e3016_80%,transparent)]",
        "after:[mask-image:linear-gradient(to_right,transparent,#0003_5%,#000a_12%,black_23%_84%,transparent)]",
        className
      )}
    />
  )
}
