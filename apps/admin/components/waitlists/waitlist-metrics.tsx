import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import { ClipboardList, Users, UsersRound } from "lucide-react"

import { Group, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { MetricChange } from "@/components/overview/overview-metrics"
import type { Overview } from "@/lib/overview-contract"
import {
  summarizeRetainedWaitlist,
  type WaitlistPage,
} from "@/lib/waitlist-contract"

export const waitlistNumbers = new Intl.NumberFormat("en-NG")

export function WaitlistMetrics({
  metrics,
  snapshot,
  asOf,
}: {
  metrics: Overview["waitlist"]
  snapshot: WaitlistPage | null
  asOf: number
}) {
  const retained = summarizeRetainedWaitlist(snapshot, asOf)
  const cards = [
    {
      label:
        !metrics && retained ? "Retained joins today" : "Daily waitlist joins",
      icon: UsersRound,
      value: metrics?.daily_joins.value ?? retained?.today,
      change: metrics?.daily_joins.change_pct,
      glow: "bg-[radial-gradient(ellipse_at_100%_0%,#087d53_0%,transparent_59%),linear-gradient(148deg,#1b3c34,#062a21_66%)]",
    },
    {
      label: "Total waitlist",
      icon: ClipboardList,
      value: metrics?.total.value ?? retained?.total,
      glow: "bg-[radial-gradient(ellipse_at_100%_0%,#32e785_0%,#097044_12%,transparent_40%),linear-gradient(148deg,#173b33,#062a21_66%)]",
    },
    {
      label: "Joined group",
      icon: Users,
      value: metrics?.joined_group?.value ?? retained?.joined,
      glow: "bg-[linear-gradient(143deg,#143e33,#072c22_72%)]",
    },
  ]

  return (
    <Group
      aria-label="Waitlist metrics"
      className="desktop-lg:gap-5 grid gap-3 sm:grid-cols-3"
    >
      {cards.map(({ label, icon: Icon, value, change, glow }) => (
        <Card
          key={label}
          className={cn(
            panelClassName,
            "desktop-lg:gap-6 desktop-lg:px-6 desktop-lg:py-[1.05rem] flex-row items-start gap-2.5 overflow-hidden p-3.5",
            glow
          )}
        >
          <Icon
            aria-hidden="true"
            className="desktop-lg:size-8 mt-0.5 size-6 shrink-0 text-[#eefcf4]"
          />
          <Group className="flex min-w-0 flex-col gap-1.5">
            <Text className="desktop-lg:text-lg text-sm text-white/95">
              {label}
            </Text>
            <Text className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Text className="text-[clamp(1.45rem,2.2vw,2.2rem)] leading-none font-bold tabular-nums">
                {value !== undefined ? (
                  waitlistNumbers.format(value)
                ) : (
                  <Text aria-label="Unavailable">—</Text>
                )}
              </Text>
              {change != null && <MetricChange change={change} />}
            </Text>
          </Group>
        </Card>
      ))}
    </Group>
  )
}
