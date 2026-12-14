"use client"

import {
  DataTable,
  type DataTableColumn,
} from "@workspace/ui/components/data-table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { cn } from "@workspace/ui/lib/utils"
import { UsersRound } from "lucide-react"
import { useState } from "react"

import { Group, Text } from "@/components/overview/overview-aria"
import {
  UserActionDialog,
  userActionCopy,
  type PendingUserAction,
} from "@/components/users/user-action-dialog"
import type { UserViewer } from "@/components/users/user-entry"
import {
  recordAccountView,
  sendUserRequest,
  usersIssue,
  usersMessage,
} from "@/components/users/users-client"
import {
  displayRoles,
  UserStatusBadge,
  userStatusLabels,
} from "@/components/users/users-table"
import { formatAdminDateTime } from "@/lib/admins-dates"
import {
  userPageSize,
  userPageSizes,
  userSearchMaxLength,
  userSort,
  usersPage,
  userStatus,
  userStatuses,
  type UserAccount,
  type UserListInput,
  type UsersPage,
} from "@/lib/users-contract"

import { AdminsMetrics } from "./admins-metrics"
import {
  badgeClassName,
  staffRoles,
  stateStyles,
  tabClassName,
  tabListClassName,
} from "./admins-styles"
import { InvitationDialog, type InvitationTarget } from "./invitation-dialog"
import { ListNotice, RecordSheet } from "./record-panel"
import { StaffEntry } from "./staff-entry"
import { StateBadge } from "./state-badge"
import { useAdminList } from "./use-admin-list"
import type { StaffDirectory } from "./use-staff-directory"

const roles = [
  { id: "staff_admin", label: "Staff admins" },
  { id: "super_admin", label: "Super admins" },
] as const

type Role = (typeof roles)[number]["id"]
type Query = Omit<UserListInput, "page" | "limit" | "sort"> &
  Required<Pick<UserListInput, "page" | "limit" | "sort">>

const statuses = [
  { value: "all", label: "All statuses" },
  ...userStatuses.map((value) => ({ value, label: userStatusLabels[value] })),
]
const sorts = {
  "-created": { id: "created_at", desc: true, label: "Newest first" },
  created: { id: "created_at", desc: false, label: "Oldest first" },
  email: { id: "email", desc: false, label: "Email A to Z" },
  "-email": { id: "email", desc: true, label: "Email Z to A" },
} as const
const detailsId = "staff-details"

const columns: DataTableColumn<UserAccount>[] = [
  {
    id: "email",
    accessorKey: "email",
    header: "Email",
    sortDescFirst: false,
    enableHiding: false,
    cell: ({ row }) => row.original.email || "Email unavailable",
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) =>
      row.original.damaged ? (
        <StateBadge state="damaged" />
      ) : (
        <UserStatusBadge status={row.original.status} />
      ),
  },
  {
    id: "roles",
    accessorKey: "roles",
    header: "Roles",
    enableSorting: false,
    cell: ({ row }) => (
      <Text className={cn(badgeClassName, stateStyles.neutral)}>
        {displayRoles(staffRoles(row.original.roles))}
      </Text>
    ),
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Created (WAT)",
    cell: ({ row }) => formatAdminDateTime(row.original.created_at),
  },
]

function StaffList({
  role,
  viewer,
  directory,
}: {
  role: Role
  viewer: UserViewer
  directory: StaffDirectory
}) {
  const list = useAdminList<UserAccount, UsersPage, Query>({
    initialQuery: {
      role,
      page: 1,
      limit: userPageSizes[0],
      sort: "-created",
    },
    read: (query, signal) =>
      sendUserRequest({ ...query, action: "list" }, usersPage, signal),
    issueOf: usersIssue,
    topics: ["admins", "users"],
  })
  const { page, issue, busy, query, disabled, drawer } = list
  const [action, setAction] = useState<PendingUserAction>()
  const [invitation, setInvitation] = useState<InvitationTarget>()
  const [announcement, setAnnouncement] = useState("")
  // The panel reads the invitation again after any change.
  const [version, setVersion] = useState(0)

  function changed(message: string) {
    setAnnouncement(message)
    setVersion((current) => current + 1)
    void list.reload()
    directory.refresh()
  }

  return (
    <Group className="flex min-w-0 flex-col gap-4">
      <DataTable
        label="Staff"
        data={page?.items}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.email || row.id}
        busy={busy}
        disabled={disabled}
        empty={
          query.search || query.status
            ? "No matching staff."
            : "No staff to show."
        }
        notice={
          busy && !page ? (
            <Text role="status" className="text-wefit-text-secondary">
              Loading staff…
            </Text>
          ) : (
            <ListNotice
              issue={issue}
              message={usersMessage(issue ?? "")}
              disabled={disabled}
              retry={() => void list.retry()}
            />
          )
        }
        search={{
          label: "Search staff",
          placeholder: "Search by email",
          value: query.search ?? "",
          maxLength: userSearchMaxLength,
          onSubmit: (search) =>
            void list.change({ search: search || undefined }),
        }}
        filters={[
          {
            label: "Filter by status",
            value: query.status ?? "all",
            options: statuses,
            onChange: (status) =>
              void list.change({ status: userStatus.safeParse(status).data }),
          },
        ]}
        sorting={{
          order: sorts[query.sort],
          options: Object.values(sorts),
          onChange: ({ id, desc }) =>
            void list.change({
              sort: userSort.parse(
                `${desc ? "-" : ""}${id === "email" ? "email" : "created"}`
              ),
            }),
        }}
        pagination={{
          page: query.page,
          size: query.limit,
          sizes: userPageSizes,
          total: page?.pagination.total ?? 0,
          onChange: (page, size) =>
            void list.paginate(page, userPageSize.parse(size)),
        }}
        selection={{ value: list.selection, onChange: list.setSelection }}
        rowAction={{
          column: "email",
          dialogId: detailsId,
          activeId: drawer?.open ? drawer.item.id : undefined,
          onOpen: (account) => {
            list.open(account)
            recordAccountView(account.id)
          },
        }}
      />
      <Text role="status" className="sr-only">
        {announcement}
      </Text>

      {drawer && (
        <RecordSheet
          id={detailsId}
          open={drawer.open}
          onClose={list.close}
          onClosed={list.dismiss}
        >
          <StaffEntry
            key={`${drawer.item.id}:${version}`}
            account={drawer.item}
            viewer={viewer}
            emails={directory.emails}
            close={list.close}
            onAction={(next) =>
              setAction({ account: drawer.item, action: next })
            }
            onSendAgain={({ email }) =>
              setInvitation({ kind: "resend", email })
            }
            onCancelInvitation={({ id, email }) =>
              setInvitation({ kind: "cancel", id, email })
            }
          />
        </RecordSheet>
      )}
      {action && (
        <UserActionDialog
          target={action}
          close={() => setAction(undefined)}
          completed={({ action: done }) => {
            setAction(undefined)
            if (done === "delete") list.close()
            changed(userActionCopy[done].done)
          }}
          refreshStale={() => void list.reload()}
        />
      )}
      {invitation && (
        <InvitationDialog
          target={invitation}
          close={() => setInvitation(undefined)}
          completed={(message, cancelled) => {
            setInvitation(undefined)
            // Cancelling deletes the account whose panel is open.
            if (cancelled) list.close()
            changed(message)
          }}
        />
      )}
    </Group>
  )
}

export function StaffTab({
  viewer,
  directory,
}: {
  viewer: UserViewer
  directory: StaffDirectory
}) {
  const superAdmin = viewer?.role === "Super Admin"
  return (
    <Tabs className="gap-4">
      <TabsList aria-label="Staff role" className={tabListClassName}>
        {roles.map((role) => (
          <TabsTrigger key={role.id} id={role.id} className={tabClassName}>
            {role.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {roles.map((role) => (
        <TabsContent
          key={role.id}
          id={role.id}
          className="flex flex-col gap-4 text-base"
        >
          <AdminsMetrics
            title={role.label}
            icon={UsersRound}
            metrics={[
              { label: "Staff admins", value: directory.staffAdmins },
              { label: "Super admins", value: directory.superAdmins },
              ...(superAdmin
                ? [{ label: "Pending invitations", value: directory.pending }]
                : []),
            ]}
          />
          <StaffList role={role.id} viewer={viewer} directory={directory} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
