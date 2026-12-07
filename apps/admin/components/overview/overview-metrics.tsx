import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import {
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  Users,
} from "lucide-react"

import type { OverviewMetric } from "@/lib/overview-contract"
import { Heading, Text } from "./overview-aria"
import { panelClassName, panelTitleClassName } from "./overview-classes"

const numbers = new Intl.NumberFormat("en-NG")
const percent = new Intl.NumberFormat("en-NG", { maximumFractionDigits: 1 })

export function OverviewMetrics({
  group,
  metrics,
}: {
  group: "waitlist" | "members"
  metrics: { label: string; metric: OverviewMetric | null }[]
}) {
  const isWaitlist = group === "waitlist"
  const Icon = isWaitlist ? ClipboardList : Users
  return (
    <Card
      className={cn(
        panelClassName,
        "overflow-hidden xl:min-h-[148px] xl:gap-[1.15rem] xl:px-7 xl:py-[0.95rem]",
        isWaitlist
          ? "overview-metrics-waitlist bg-[radial-gradient(ellipse_at_100%_0%,#63df9c_0%,#258657_13%,transparent_35%),linear-gradient(151deg,#153930e0,#06201bea_52%,#0a2924ed)]"
          : "desktop-lg:pl-8 bg-[radial-gradient(ellipse_at_100%_0%,#ee866a_0%,#a55243_10%,transparent_34%),linear-gradient(151deg,#153930e0,#06201bea_52%,#0a2924ed)]"
      )}
    >
      <Heading
        level={2}
        className={cn(panelTitleClassName, "xl:[&_svg]:size-8")}
      >
        <Icon aria-hidden="true" />
        {isWaitlist ? "Waitlist" : "Member users"}
      </Heading>
      <Card
        className={cn(
          "min-w-0 flex-row flex-wrap gap-x-0 gap-y-[0.85rem] rounded-none bg-transparent p-0 ring-0 *:basis-1/2",
          isWaitlist
            ? "xl:*:grow xl:*:basis-0 xl:[&>:first-child]:grow-[.85] xl:[&>:nth-child(2)]:pl-[clamp(1rem,2.55vw,2.5rem)]"
            : "desktop-lg:flex-nowrap desktop-lg:*:basis-0 desktop-lg:*:grow desktop-lg:[&>:not(:first-child)]:pl-4 desktop-lg:[&>:nth-child(3)]:border-s"
        )}
      >
        {metrics.map(({ label, metric }) => (
          <Card
            key={label}
            className="min-w-0 gap-[0.38rem] rounded-none border-s border-[#defaf036] bg-transparent px-[0.45rem] py-0 ring-0 odd:border-s-0 odd:pl-0 xl:gap-1 xl:pr-0 xl:pl-[clamp(0.45rem,1.45vw,1.5rem)] xl:odd:pl-0"
          >
            <Text className="desktop-lg:whitespace-nowrap text-sm text-white/95 xl:text-base">
              {label}
            </Text>
            <Text className="flex flex-wrap items-baseline gap-x-3.5">
              <Text className="font-heading text-[clamp(1.5rem,2.2vw,2.1rem)] leading-none font-bold tabular-nums">
                {metric ? (
                  numbers.format(metric.value)
                ) : (
                  <Text aria-label="Unavailable">—</Text>
                )}
              </Text>
              {metric && metric.change_pct !== null && (
                <MetricChange change={metric.change_pct} />
              )}
            </Text>
          </Card>
        ))}
      </Card>
    </Card>
  )
}

export function MetricChange({ change }: { change: number }) {
  const Icon = change < 0 ? ArrowDownRight : ArrowUpRight
  return (
    <Text
      className={cn(
        "inline-flex items-center gap-1.5 text-sm font-bold tabular-nums xl:text-lg",
        change < 0 ? "text-wefit-coral" : "text-wefit-positive"
      )}
    >
      {change !== 0 && <Icon className="size-4 xl:size-5" aria-hidden="true" />}
      <Text className="sr-only">
        {change < 0 ? "Down " : change > 0 ? "Up " : "Change "}
      </Text>
      {percent.format(Math.abs(change))}%
    </Text>
  )
}
