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

  return (
    <OverviewShell data={data} viewer={viewer}>
      {!waitlist && !members ? (
        <Card className={panelClassName}>
          <Text
            elementType="p"
            role="status"
            className="text-wefit-text-secondary"
          >
            {data
              ? "No overview data is available for your role."
              : "Overview data is currently unavailable."}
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
            {waitlist && (
              <OverviewMetrics
                group="waitlist"
                metrics={[
                  {
                    label: "Daily waitlist joins",
                    metric: waitlist.daily_joins,
                  },
                  { label: "Total waitlist", metric: waitlist.total },
                ]}
              />
            )}
            {members && (
              <OverviewMetrics
                group="members"
                metrics={[
                  { label: "Daily signups", metric: members.daily_signups },
                  { label: "Total signups", metric: members.total_signups },
                  {
                    label: "Daily subscriptions",
                    metric: members.daily_subscriptions,
                  },
                  {
                    label: "Subscribed members",
                    metric: members.subscribed_members,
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
            {waitlist && (
              <OverviewTrend
                group="waitlist_period"
                trend={waitlist.trend}
                periods={periods}
              />
            )}
            {members && (
              <OverviewTrend
                group="members_period"
                trend={members.trend}
                periods={periods}
              />
            )}
          </Card>
          {(waitlist?.recent || members?.recent) && (
            <Card
              className={cn(
                sectionRow,
                pairedPanels,
                "xl:[&>:nth-child(2)]:grow-[1.058]"
              )}
            >
              {waitlist?.recent && (
                <OverviewRecent group="waitlist" rows={waitlist.recent} />
              )}
              {members?.recent && (
                <OverviewRecent group="members" rows={members.recent} />
              )}
            </Card>
          )}
        </>
      )}
    </OverviewShell>
  )
}
