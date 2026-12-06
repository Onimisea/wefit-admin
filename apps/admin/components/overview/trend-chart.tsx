"use client"

import { LinearGradient } from "@visx/gradient"
import { ChartContainer } from "@workspace/ui/components/chart"
import { Group, Text } from "react-aria-components"
import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"

import type { OverviewPeriod, OverviewPoint } from "@/lib/overview-contract"

const formats: Record<OverviewPeriod, Intl.DateTimeFormatOptions> = {
  daily: { month: "short", day: "numeric" },
  weekly: { month: "short", day: "numeric" },
  monthly: { month: "short", year: "2-digit" },
  yearly: { year: "numeric" },
}

export function TrendChart({
  data,
  period,
  color,
  title,
}: {
  data: OverviewPoint[]
  period: OverviewPeriod
  color: "lime" | "cyan"
  title: string
}) {
  const fill = `overview-${color}-fill`
  const date = new Intl.DateTimeFormat("en-US", {
    ...formats[period],
    timeZone: "UTC",
  })
  const points = data.map(({ start, count }) => ({
    label: date.format(new Date(start)),
    count,
  }))
  const counts = data.map(({ count }) => count)
  const highest = Math.max(0, ...counts)
  const lowest = Math.min(highest, ...counts)
  const step = 5 * Math.max(1, Math.ceil(highest / 60))
  const bottom = Math.floor(lowest / (step * 2)) * step
  const top = Math.ceil((highest + step / 2) / step) * step
  const ticks = Array.from(
    { length: (top - bottom) / step + 1 },
    (_, index) => bottom + index * step
  )
  const chartColor = color === "lime" ? "var(--color-wefit-lime)" : "#63dff5"
  return (
    <Group aria-label={title + " chart"} className="min-w-0">
      <ChartContainer className="aspect-auto h-44 w-full max-w-full xl:h-[168px] [&_.recharts-default-tooltip]:rounded-lg! [&_.recharts-default-tooltip]:border-border! [&_.recharts-default-tooltip]:bg-popover! [&_.recharts-default-tooltip]:text-popover-foreground!">
        <AreaChart
          data={points}
          accessibilityLayer
          margin={{ top: 8, left: 0, right: 0 }}
        >
          <LinearGradient
            id={fill}
            from={chartColor}
            to={chartColor}
            fromOpacity={0.48}
            toOpacity={0.025}
          />
          <CartesianGrid vertical={false} stroke="rgba(221,255,247,.18)" />
          <XAxis
            dataKey="label"
            tick={{ fill: "#e2ede8", fontSize: 14 }}
            tickMargin={8}
            minTickGap={18}
            padding={{ left: 19, right: 19 }}
          />
          <YAxis
            width={38}
            allowDecimals={false}
            domain={[bottom, top]}
            ticks={ticks}
            tick={{ fill: "#e2ede8", fontSize: 14 }}
            interval={0}
            tickMargin={10}
          />
          <Tooltip isAnimationActive={false} />
          <Area
            type="linear"
            dataKey="count"
            name="Signups"
            baseValue={bottom}
            fill={`url(#${fill})`}
            stroke={chartColor}
            strokeWidth={3}
            dot={{ r: 5, fill: chartColor, strokeWidth: 0 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ChartContainer>
      <Text elementType="p" className="sr-only">
        {points
          .map(({ label, count }) => `${label}, ${count} signups`)
          .join("; ")}
      </Text>
    </Group>
  )
}
