import { Card } from "@workspace/ui/components/card"

import { Heading, Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { OverviewShell } from "@/components/overview/overview-shell"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"

export default async function ProfilePage() {
  const viewer = await getAdminViewer(await requireAdminHandle())

  return (
    <OverviewShell data={null} viewer={viewer} title="Profile">
      <Card className={panelClassName}>
        {viewer ? (
          <>
            <Heading level={2} className="text-lg font-semibold">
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
              className="font-mono text-sm [overflow-wrap:anywhere]"
              data-testid="user-id"
            >
              {viewer.user_id}
            </Text>
            <Text elementType="p" className="text-wefit-text-secondary text-sm">
              Send this ID to a super admin if you need to be promoted.
            </Text>
          </>
        ) : (
          <Text role="status" className="text-wefit-text-secondary">
            Profile details are currently unavailable.
          </Text>
        )}
      </Card>
    </OverviewShell>
  )
}
