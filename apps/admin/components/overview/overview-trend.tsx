import { Card } from "@workspace/ui/components/card"
import { buttonColorTransition } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import Link from "next/link"

import type { OverviewPeriod, OverviewPoint } from "@/lib/overview-contract"
import { TrendChart } from "./trend-chart"
import { Group, Heading, Text } from "./overview-aria"
import {
  emptyClassName,
  panelClassName,
  panelHeaderClassName,
  panelTitleClassName,
} from "./overview-classes"

const periods = [
  ["daily", "Daily"],
  ["weekly", "Weekly"],
  ["monthly", "Monthly"],
  ["yearly", "Yearly"],
] as const

export type OverviewPeriods = {
  waitlist_period: OverviewPeriod
  members_period: OverviewPeriod
}

export function OverviewTrend({
  group,
  trend,
  periods: selected,
}: {
  group: keyof OverviewPeriods
  trend: OverviewPoint[] | undefined
  periods: OverviewPeriods
}) {
  const waitlist = group === "waitlist_period"
  const title = waitlist ? "Waitlist signups" : "Member signups"
  return (
    <Card
      className={cn(
        panelClassName,
        "overview-trend xl:min-h-[253px] xl:gap-2.5 xl:px-[1.65rem] xl:py-[1.1rem]"
      )}
    >
      <Group className={panelHeaderClassName}>
        <Heading level={2} className={panelTitleClassName}>
          {title}
        </Heading>
        <Group
          aria-label={title + " period"}
          className="flex min-w-0 flex-wrap items-center gap-[0.14rem]"
        >
          {periods.map(([period, label]) => (
            <Link
              key={period}
              href={{ pathname: "/", query: { ...selected, [group]: period } }}
              aria-current={selected[group] === period ? "true" : undefined}
              prefetch={false}
              scroll={false}
              className={cn(
                buttonColorTransition,
                "inline-flex min-h-8 items-center rounded-full px-[0.82rem] py-[0.2rem] text-[0.85rem] hover:bg-[#d0fb88] hover:text-[#122010] aria-[current=true]:bg-[#d0fb88] aria-[current=true]:font-bold aria-[current=true]:text-[#122010]"
              )}
            >
              {label}
            </Link>
          ))}
        </Group>
      </Group>
      {trend?.length ? (
        <TrendChart
          data={trend}
          period={selected[group]}
          color={waitlist ? "lime" : "cyan"}
          title={title}
        />
      ) : (
        <Text elementType="p" role="status" className={emptyClassName}>
          {trend
            ? "No signups in this period."
            : waitlist
              ? "Overview data is currently unavailable."
              : "Member signup data is currently unavailable."}
        </Text>
      )}
    </Card>
  )
}
