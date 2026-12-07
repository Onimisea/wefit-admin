"use client"

import { Card } from "@workspace/ui/components/card"
import { usePathname } from "next/navigation"

import { Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { OverviewShell } from "@/components/overview/overview-shell"

export default function Loading() {
  const waitlist = usePathname() === "/waitlists"
  return (
    <OverviewShell
      title={waitlist ? "Waitlist" : "Overview"}
      activeHref={waitlist ? "/waitlists" : "/"}
      viewer={undefined}
      data={null}
    >
      <Card className={panelClassName} aria-busy="true">
        <Text role="status">Loading {waitlist ? "Waitlist" : "Overview"}…</Text>
      </Card>
    </OverviewShell>
  )
}
