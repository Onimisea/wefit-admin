import { Card } from "@workspace/ui/components/card"

import { AdminsDashboard } from "@/components/admins/admins-dashboard"
import { Text } from "@/components/overview/overview-aria"
import { panelClassName } from "@/components/overview/overview-classes"
import { OverviewShell } from "@/components/overview/overview-shell"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"

export default async function AdminsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const viewer = await getAdminViewer(await requireAdminHandle())
  const { tab } = await searchParams
  const initialTab = tab === "invitations" || tab === "activity" ? tab : "staff"

  return (
    <OverviewShell
      title="Admins"
      subtitle="Manage staff, invitations and platform activity."
      activeHref="/admins"
      viewer={viewer}
      data={null}
    >
      {viewer ? (
        <AdminsDashboard viewer={viewer} initialTab={initialTab} />
      ) : (
        <Card className={panelClassName}>
          <Text role="status" className="text-wefit-text-secondary">
            We couldn’t check your access. Refresh the page to try again.
          </Text>
        </Card>
      )}
    </OverviewShell>
  )
}
