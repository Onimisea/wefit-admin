"use client"

import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { useState } from "react"

import type { UserViewer } from "@/components/users/user-entry"

import { ActivityTab } from "./activity-tab"
import { tabClassName, tabListClassName } from "./admins-styles"
import { InvitationsTab } from "./invitations-tab"
import { StaffTab } from "./staff-tab"
import { useStaffDirectory } from "./use-staff-directory"

export const adminTabs = ["staff", "invitations", "activity"] as const
export type AdminTab = (typeof adminTabs)[number]

const labels: Record<AdminTab, string> = {
  staff: "Staff",
  invitations: "Invitations",
  activity: "Activity",
}

export function AdminsDashboard({
  viewer,
  initialTab,
}: {
  viewer: NonNullable<UserViewer>
  initialTab: AdminTab
}) {
  const superAdmin = viewer.role === "Super Admin"
  const [tab, setTab] = useState<AdminTab>(initialTab)
  const directory = useStaffDirectory(superAdmin)

  // Invitations and the activity log are the super admin's alone.
  if (!superAdmin) return <StaffTab viewer={viewer} directory={directory} />

  return (
    <Tabs
      selectedKey={tab}
      onSelectionChange={(key) => {
        const next = key as AdminTab
        setTab(next)
        // Kept in the address without reading the page from the server again.
        window.history.replaceState(null, "", `/admins?tab=${next}`)
      }}
      className="gap-4"
    >
      <TabsList aria-label="Admin sections" className={tabListClassName}>
        {adminTabs.map((id) => (
          <TabsTrigger key={id} id={id} className={tabClassName}>
            {labels[id]}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent id="staff" className="text-base">
        <StaffTab viewer={viewer} directory={directory} />
      </TabsContent>
      <TabsContent id="invitations" className="text-base">
        <InvitationsTab directory={directory} />
      </TabsContent>
      <TabsContent id="activity" className="text-base">
        <ActivityTab emails={directory.emails} />
      </TabsContent>
    </Tabs>
  )
}
