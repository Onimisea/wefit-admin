import { Card } from "@workspace/ui/components/card"

import { ReauthenticationSetup } from "@/components/auth/reauthentication-setup"
import { Heading, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { OverviewShell } from "@/components/overview/overview-shell"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"

export default async function ProfilePage() {
  const handle = await requireAdminHandle()
  const [viewer, overview] = await Promise.all([
    getAdminViewer(handle),
    getOverview(handle, "daily", "daily"),
  ])

  return (
    <OverviewShell data={overview} viewer={viewer} title="Profile">
      <Card className={panelClassName}>
        {viewer ? (
          <>
            <Heading level={2} className="text-lg font-bold">
              Account details
            </Heading>
            <Text elementType="p" className="[overflow-wrap:anywhere]">
              {viewer.email}
            </Text>
            <Text elementType="p" className="text-wefit-text-secondary">
              {viewer.role}
            </Text>
            <Text elementType="p" className="text-wefit-text-secondary">
              User ID
            </Text>
            <Text
              elementType="p"
              className="text-sm [overflow-wrap:anywhere]"
              data-testid="user-id"
            >
              {viewer.user_id}
            </Text>
            <Text elementType="p" className="text-sm text-wefit-text-secondary">
              Send this ID to a super admin if you need to be promoted.
            </Text>
          </>
        ) : (
          <Text role="status" className="text-wefit-text-secondary">
            Profile details are currently unavailable.
          </Text>
        )}
      </Card>
      {viewer && <ReauthenticationSetup email={viewer.email} />}
    </OverviewShell>
  )
}
