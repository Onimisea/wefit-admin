"use client"

import {
  DataTable,
  type DataTableColumn,
} from "@workspace/ui/components/data-table"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
} from "@workspace/ui/components/item"
import { PillPrimaryAction } from "@workspace/ui/components/pill-form-controls"
import { SheetFooter } from "@workspace/ui/components/sheet"
import { CalendarDays, Info, Mail, Shield, Users } from "lucide-react"
import { useState } from "react"

import { Group, Text } from "@/components/overview/overview-aria"
import {
  invitationsPage,
  invitationStatus,
  invitationStatuses,
  type AdminRequest,
  type Invitation,
  type InvitationsPage,
} from "@/lib/admins-contract"
import { formatAdminDateTime, invitationSentAt } from "@/lib/admins-dates"
import {
  userPageSize,
  userPageSizes,
  userSearchMaxLength,
  userSort,
} from "@/lib/users-contract"

import { adminsIssue, adminsMessage, sendAdminRequest } from "./admins-client"
import { AdminsMetrics } from "./admins-metrics"
import { stateLabels } from "./admins-styles"
import { InvitationDialog, type InvitationTarget } from "./invitation-dialog"
import {
  dangerButtonClassName,
  footerClassName,
  ListNotice,
  RecordPanel,
  RecordSheet,
} from "./record-panel"
import { StateBadge } from "./state-badge"
import { useAdminList } from "./use-admin-list"
import type { StaffDirectory } from "./use-staff-directory"

type Query = Omit<
  Extract<AdminRequest, { action: "invitations" }>,
  "action" | "page" | "limit" | "sort"
> & {
  page: number
  limit: (typeof userPageSizes)[number]
  sort: ReturnType<typeof userSort.parse>
}

const statuses = [
  { value: "all", label: "All statuses" },
  ...invitationStatuses.map((value) => ({ value, label: stateLabels[value]! })),
]
const sorts = {
  "-created": { id: "created_at", desc: true, label: "Newest first" },
  created: { id: "created_at", desc: false, label: "Oldest first" },
  email: { id: "email", desc: false, label: "Email A to Z" },
  "-email": { id: "email", desc: true, label: "Email Z to A" },
} as const
const detailsId = "invitation-details"
const sentAt = (row: Invitation) =>
  formatAdminDateTime(invitationSentAt(row.expires_at))

const columns: DataTableColumn<Invitation>[] = [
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
    cell: ({ row }) => (
      <StateBadge
        state={row.original.damaged ? "damaged" : row.original.status}
      />
    ),
  },
  {
    id: "sent",
    header: "Sent",
    enableSorting: false,
    cell: ({ row }) => sentAt(row.original),
  },
  {
    id: "expires",
    header: "Expires",
    enableSorting: false,
    cell: ({ row }) => formatAdminDateTime(row.original.expires_at),
  },
]

const explanations: Record<string, string> = {
  pending:
    "This invitation is still open. Send it again if it did not arrive, or cancel it to withdraw access. Each email carries a temporary password that works for 48 hours.",
  expired:
    "The temporary password has run out. Send the invitation again to issue a new one that works for 48 hours.",
  accepted:
    "They have set their own password. Remove the staff role on the Staff tab to end their access.",
}

function InvitationEntry({
  invitation,
  close,
  onSendAgain,
  onCancel,
}: {
  invitation: Invitation
  close: () => void
  onSendAgain: () => void
  onCancel: () => void
}) {
  const open =
    invitation.status === "pending" || invitation.status === "expired"
  return (
    <RecordPanel
      title="Invitation details"
      closeLabel="Close invitation details"
      close={close}
      heading={invitation.email || "Email unavailable"}
      badges={<StateBadge state={invitation.status} />}
      alert={invitation.damaged ? adminsMessage("record_damaged") : undefined}
      details={[
        { label: "Sent", value: sentAt(invitation), icon: CalendarDays },
        {
          label: "Expires",
          value: formatAdminDateTime(invitation.expires_at),
          icon: CalendarDays,
        },
        { label: "Role", value: "Staff admin", icon: Users },
        {
          label: "First invited",
          value: formatAdminDateTime(invitation.created_at),
          icon: Mail,
        },
      ]}
    >
      <Item variant="outline" className="items-start border-[#91b2a580]">
        <ItemMedia>
          {open ? (
            <Info aria-hidden="true" className="size-5 text-[#a2f5b4]" />
          ) : (
            <Shield aria-hidden="true" className="size-5 text-[#a2f5b4]" />
          )}
        </ItemMedia>
        <ItemContent>
          <ItemDescription className="line-clamp-none text-wefit-white">
            {explanations[invitation.status] ??
              "This invitation can't be read."}
          </ItemDescription>
        </ItemContent>
      </Item>
      {open && (
        <SheetFooter className={footerClassName}>
          <PillPrimaryAction onPress={onSendAgain}>
            Send again
          </PillPrimaryAction>
          <PillPrimaryAction
            onPress={onCancel}
            className={dangerButtonClassName}
          >
            Cancel invitation
          </PillPrimaryAction>
        </SheetFooter>
      )}
    </RecordPanel>
  )
}

export function InvitationsTab({ directory }: { directory: StaffDirectory }) {
  const list = useAdminList<Invitation, InvitationsPage, Query>({
    initialQuery: { page: 1, limit: userPageSizes[0], sort: "-created" },
    read: (query, signal) =>
      sendAdminRequest(
        { ...query, action: "invitations" },
        invitationsPage,
        signal
      ),
    issueOf: adminsIssue,
    topics: ["admins"],
  })
  const { page, issue, busy, query, disabled, drawer } = list
  const [target, setTarget] = useState<InvitationTarget>()
  const [announcement, setAnnouncement] = useState("")

  return (
    <Group className="flex min-w-0 flex-col gap-4">
      <AdminsMetrics
        title="Staff invitations"
        icon={Mail}
        metrics={[
          { label: "Pending invitations", value: directory.pending },
          { label: "Total invitations", value: directory.invitations },
        ]}
      />
      <Group className="flex justify-start">
        <PillPrimaryAction
          className="w-full sm:w-auto"
          isDisabled={disabled}
          onPress={() => setTarget({ kind: "invite" })}
        >
          Invite staff admin
        </PillPrimaryAction>
      </Group>
      <DataTable
        label="Invitations"
        data={page?.items}
        columns={columns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.email || row.id}
        busy={busy}
        disabled={disabled}
        empty={
          query.search || query.status
            ? "No matching invitations."
            : "No invitations yet."
        }
        notice={
          busy && !page ? (
            <Text role="status" className="text-wefit-text-secondary">
              Loading invitations…
            </Text>
          ) : (
            <ListNotice
              issue={issue}
              message={adminsMessage(issue ?? "")}
              disabled={disabled}
              retry={() => void list.retry()}
            />
          )
        }
        search={{
          label: "Search invitations",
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
              void list.change({
                status: invitationStatus.safeParse(status).data,
              }),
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
          onOpen: list.open,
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
          <InvitationEntry
            invitation={drawer.item}
            close={list.close}
            onSendAgain={() =>
              setTarget({ kind: "resend", email: drawer.item.email })
            }
            onCancel={() =>
              setTarget({
                kind: "cancel",
                id: drawer.item.id,
                email: drawer.item.email,
              })
            }
          />
        </RecordSheet>
      )}
      {target && (
        <InvitationDialog
          target={target}
          close={() => setTarget(undefined)}
          completed={(message, cancelled) => {
            setTarget(undefined)
            setAnnouncement(message)
            if (cancelled) list.close()
            void list.reload()
            directory.refresh()
          }}
        />
      )}
    </Group>
  )
}
