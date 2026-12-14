import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import type { LucideIcon } from "lucide-react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import {
  panelClassName,
  panelTitleClassName,
} from "@/components/overview/overview-classes"

const numbers = new Intl.NumberFormat("en-NG")

/** The Users page's metric panel, with this page's headings. */
export function AdminsMetrics({
  title,
  icon: Icon,
  metrics,
}: {
  title: string
  icon: LucideIcon
  metrics: { label: string; value: number | undefined }[]
}) {
  return (
    <Card
      className={cn(
        panelClassName,
        "overflow-hidden bg-[radial-gradient(ellipse_at_100%_0%,#ee866a_0%,#a55243_10%,transparent_34%),linear-gradient(151deg,#153930e0,#06201bea_52%,#0a2924ed)] xl:px-7"
      )}
    >
      <Heading level={2} className={panelTitleClassName}>
        <Icon aria-hidden="true" />
        {title}
      </Heading>
      <Group className="flex flex-wrap gap-y-3">
        {metrics.map(({ label, value }) => (
          <Group
            key={label}
            className="flex min-w-36 flex-1 flex-col gap-1 border-s border-[#defaf036] px-4 first:border-s-0 first:ps-0"
          >
            <Text className="text-sm text-white/95 xl:text-base">{label}</Text>
            <Text className="font-heading text-[clamp(1.5rem,2.2vw,2.1rem)] leading-none font-bold tabular-nums">
              {value === undefined ? (
                <Text aria-label="Unavailable">—</Text>
              ) : (
                numbers.format(value)
              )}
            </Text>
          </Group>
        ))}
      </Group>
    </Card>
  )
}
