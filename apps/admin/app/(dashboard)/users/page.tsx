import { redirect } from "next/navigation"

import { OverviewShell } from "@/components/overview/overview-shell"
import { RecordView } from "@/components/overview/record-view"
import { UsersDashboard } from "@/components/users/users-dashboard"
import { getAdminViewer, requireAdminHandle } from "@/lib/server/admin-viewer"
import { getOverview } from "@/lib/server/overview"
import { getUsersPage, usersError } from "@/lib/server/users"
import { userSearch } from "@/lib/users-contract"

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const handle = await requireAdminHandle()
  const search = userSearch.safeParse((await searchParams).search).data
  const [viewer, overview, initial] = await Promise.all([
    getAdminViewer(handle),
    getOverview(handle, "daily", "daily"),
    getUsersPage(handle, { search, background: true }).then(
      (page) => ({ page, error: null }),
      (error: unknown) => ({ page: null, error: usersError(error).code })
    ),
  ])
  if (initial.error === "session_expired") redirect("/signin")

  return (
    <OverviewShell
      title="Users"
      activeHref="/users"
      viewer={viewer}
      data={overview}
    >
      <UsersDashboard
        initial={initial}
        initialSearch={search}
        viewer={viewer}
        metrics={overview?.users}
      />
      <RecordView page="users" />
    </OverviewShell>
  )
}
