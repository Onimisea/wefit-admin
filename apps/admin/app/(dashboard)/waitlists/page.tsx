import { redirect } from "next/navigation"

import { OverviewShell } from "@/components/overview/overview-shell"
import { WaitlistDashboard } from "@/components/waitlists/waitlist-dashboard"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"
import {
  getWaitlistPage,
  getWaitlistPermissions,
  waitlistError,
} from "@/lib/server/waitlists"

export default async function WaitlistsPage() {
  const handle = await requireAdminHandle()
  const [overview, viewer, initial] = await Promise.all([
    getOverview(handle, "daily", "daily"),
    getAdminViewer(handle),
    getWaitlistPage(handle).then(
      (page) => ({ page, error: null }),
      (error: unknown) => ({ page: null, error: waitlistError(error).code })
    ),
  ])
  if (initial.error === "session_expired") redirect("/signin")
  const permissions =
    initial.page && initial.page.can_admit === undefined
      ? await getWaitlistPermissions(
          handle,
          viewer?.user_id,
          viewer?.role === "Super Admin"
        )
      : undefined

  return (
    <OverviewShell
      title="Waitlist"
      subtitle="Manage waitlist members, track progress, and convert to groups."
      activeHref="/waitlists"
      viewer={viewer}
      data={overview}
      reauthenticationRequired={initial.error === "reauthentication_required"}
    >
      <WaitlistDashboard
        initial={{ ...initial, asOf: Date.now() }}
        metrics={overview?.waitlist}
        permissions={permissions}
        canDelete={viewer?.role === "Super Admin"}
      />
    </OverviewShell>
  )
}
