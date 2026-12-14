"use client"

import { Card } from "@workspace/ui/components/card"
import { usePathname } from "next/navigation"

import { Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { overviewDestinations } from "@/components/overview/overview-navigation"
import { OverviewShell } from "@/components/overview/overview-shell"

export default function Loading() {
  const pathname = usePathname()
  const destination =
    overviewDestinations.find(({ href }) => href === pathname) ??
    overviewDestinations[0]

  return (
    <OverviewShell
      title={destination.label}
      activeHref={destination.href}
      viewer={undefined}
      data={null}
    >
      <Card className={panelClassName} aria-busy="true">
        <Text role="status">Loading {destination.label}…</Text>
      </Card>
    </OverviewShell>
  )
}
