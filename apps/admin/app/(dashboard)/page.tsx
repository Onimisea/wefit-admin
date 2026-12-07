import { Card } from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import { Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"

import { OverviewMetrics } from "@/components/overview/overview-metrics"
import { OverviewRecent } from "@/components/overview/overview-recent"
import { OverviewShell } from "@/components/overview/overview-shell"
import { OverviewTrend } from "@/components/overview/overview-trend"
import { readPeriod } from "@/lib/overview-contract"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"

const sectionRow =
  "min-w-0 gap-(--overview-gap) rounded-none bg-transparent p-0 ring-0"

const pairedPanels = "xl:flex-row xl:gap-7 xl:*:flex-1"
const zeroMetric = { value: 0, change_pct: null }

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const query = await searchParams
  const periods = {
    waitlist_period: readPeriod(query.waitlist_period),
    members_period: readPeriod(query.members_period),
  }
  const handle = await requireAdminHandle()
  const [data, viewer] = await Promise.all([
    getOverview(handle, periods.waitlist_period, periods.members_period),
    getAdminViewer(handle),
  ])
  const { waitlist, members } = data ?? {}
  const unavailable = data === null

  return (
    <OverviewShell
      title="Overview"
      subtitle="Track signups, subscriptions, and member growth at a glance."
      activeHref="/"
      data={data}
      viewer={viewer}
    >
      {data && !waitlist && !members ? (
        <Card className={panelClassName}>
          <Text
            elementType="p"
            role="status"
            className="text-wefit-text-secondary"
          >
            No overview data is available for your role.
          </Text>
        </Card>
      ) : (
        <>
          <Card
            className={cn(
              sectionRow,
              "lg:flex-row lg:*:flex-1 xl:gap-[1.65rem] lg:[&>:nth-child(2)]:grow-[1.56]"
            )}
          >
            {(waitlist || unavailable) && (
              <OverviewMetrics
                group="waitlist"
                metrics={[
                  {
                    label: "Daily waitlist joins",
                    metric: waitlist?.daily_joins ?? null,
                  },
                  { label: "Total waitlist", metric: waitlist?.total ?? null },
                ]}
              />
            )}
            {(members || unavailable) && (
              <OverviewMetrics
                group="members"
                metrics={[
                  {
                    label: "Daily signups",
                    metric: members?.daily_signups ?? null,
                  },
                  {
                    label: "Total signups",
                    metric: members?.total_signups ?? null,
                  },
                  {
                    label: "Daily subscriptions",
                    metric: members
                      ? (members.daily_subscriptions ?? zeroMetric)
                      : null,
                  },
                  {
                    label: "Subscribed members",
                    metric: members
                      ? (members.subscribed_members ?? zeroMetric)
                      : null,
                  },
                ]}
              />
            )}
          </Card>
          <Card
            className={cn(
              sectionRow,
              pairedPanels,
              "xl:[&>:nth-child(2)]:grow-[1.026]"
            )}
          >
            {(waitlist || unavailable) && (
              <OverviewTrend
                group="waitlist_period"
                trend={waitlist?.trend}
                periods={periods}
              />
            )}
            {(members || unavailable) && (
              <OverviewTrend
                group="members_period"
                trend={members?.trend}
                periods={periods}
              />
            )}
          </Card>
          {(waitlist?.recent || members?.recent || unavailable) && (
            <Card
              className={cn(
                sectionRow,
                pairedPanels,
                "xl:[&>:nth-child(2)]:grow-[1.058]"
              )}
            >
              {(waitlist?.recent || unavailable) && (
                <OverviewRecent group="waitlist" rows={waitlist?.recent} />
              )}
              {(members?.recent || unavailable) && (
                <OverviewRecent group="members" rows={members?.recent} />
              )}
            </Card>
          )}
        </>
      )}
    </OverviewShell>
  )
}
