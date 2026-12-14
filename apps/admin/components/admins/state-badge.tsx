import { cn } from "@workspace/ui/lib/utils"
import { TriangleAlert } from "lucide-react"

import { Text } from "@/components/overview/overview-aria"

import { badgeClassName, stateLabels, stateStyles } from "./admins-styles"

/** An invitation's state, or the warning on a damaged record. */
export function StateBadge({ state }: { state: string }) {
  const damaged = state === "damaged"
  return (
    <Text
      className={cn(badgeClassName, stateStyles[state] ?? stateStyles.neutral)}
    >
      {damaged && <TriangleAlert aria-hidden="true" className="size-4" />}
      {damaged ? "Damaged" : (stateLabels[state] ?? (state || "Unknown"))}
    </Text>
  )
}
