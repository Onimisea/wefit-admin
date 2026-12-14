import { redirect } from "next/navigation"

import { OverviewShell } from "@/components/overview/overview-shell"
import { RecordView } from "@/components/overview/record-view"
import { WaitlistDashboard } from "@/components/waitlists/waitlist-dashboard"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"
import { getWaitlistPage, waitlistError } from "@/lib/server/waitlists"

export default async function WaitlistsPage() {
  const handle = await requireAdminHandle()
  const [overview, viewer, initial] = await Promise.all([
    getOverview(handle, "daily", "daily"),
    getAdminViewer(handle),
    getWaitlistPage(handle, { background: true }).then(
      (page) => ({ page, error: null }),
      (error: unknown) => ({ page: null, error: waitlistError(error).code })
    ),
  ])
  if (initial.error === "session_expired") redirect("/signin")

  return (
    <OverviewShell
      title="Waitlist"
      subtitle="Manage waitlist members, track progress, and convert to groups."
      activeHref="/waitlists"
      viewer={viewer}
      data={overview}
    >
      <WaitlistDashboard
        initial={{ ...initial, asOf: Date.now() }}
        metrics={overview?.waitlist}
        canAdmit={viewer?.permissions.includes("waitlist.admit")}
        canDelete={viewer?.permissions.includes("waitlist.delete")}
        canCorrect={viewer?.permissions.includes("waitlist.manage")}
      />
      <RecordView page="waitlists" />
    </OverviewShell>
  )
}
