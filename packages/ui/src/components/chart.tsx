"use client"

import { cn } from "cn"
import type { ComponentProps } from "react"
import { ResponsiveContainer } from "recharts"

import { Card } from "@workspace/ui/components/card"

export function ChartContainer({
  children,
  className,
}: Pick<ComponentProps<typeof ResponsiveContainer>, "children"> & {
  className: string
}) {
  return (
    <Card
      data-slot="chart"
      className={cn(
        "aspect-video min-w-0 overflow-hidden rounded-none bg-transparent p-0 text-xs ring-0",
        className
      )}
    >
      <ResponsiveContainer initialDimension={{ width: 320, height: 176 }}>
        {children}
      </ResponsiveContainer>
    </Card>
  )
}
