"use client"

import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { PillPrimaryAction } from "@workspace/ui/components/pill-form-controls"
import { SheetFooter } from "@workspace/ui/components/sheet"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { CalendarDays, Mail, Shield, Users } from "lucide-react"
import { useEffect, useState } from "react"

import { useRealtimeChange } from "@/components/realtime/realtime-provider"
import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { userActionCopy } from "@/components/users/user-action-dialog"
import {
  availableUserActions,
  type UserViewer,
} from "@/components/users/user-entry"
import { usersMessage } from "@/components/users/users-client"
import { displayRoles, UserStatusBadge } from "@/components/users/users-table"
import {
  auditPage,
  invitationsPage,
  type AuditLine,
  type Invitation,
} from "@/lib/admins-contract"
import { formatAdminDateTime } from "@/lib/admins-dates"
import type { UserAccount, UserAction } from "@/lib/users-contract"

import { eventCopy, isView } from "./activity-events"
import { sendAdminRequest } from "./admins-client"
import {
  staffRoles,
  stateLabels,
  tabClassName,
  tabListClassName,
} from "./admins-styles"
import {
  dangerButtonClassName,
  footerClassName,
  RecordPanel,
} from "./record-panel"

// The API refuses these until the invitation is accepted.
const needsAcceptance = new Set<UserAction>([
  "reset_authenticator",
  "remove_staff_admin",
])

/** undefined while looking, null when there is none or it could not be read. */
function useInvitation(account: UserAccount, superAdmin: boolean) {
  const [found, setFound] = useState<Invitation | null | undefined>(
    superAdmin ? undefined : null
  )
  const [changes, setChanges] = useState(0)
  useRealtimeChange(() => setChanges((count) => count + 1), ["admins"])
  useEffect(() => {
    if (!superAdmin) return
    const controller = new AbortController()
    sendAdminRequest(
      {
        action: "invitations",
        search: account.email,
        limit: 100,
        background: true,
      },
      invitationsPage,
      controller.signal
    ).then(
      ({ items }) =>
        setFound(items.find((each) => each.account_id === account.id) ?? null),
      () => {
        // A later read that fails leaves what was found.
        if (!controller.signal.aborted) setFound((shown) => shown ?? null)
      }
    )
    return () => controller.abort()
  }, [account.id, account.email, superAdmin, changes])
  return found
}

const sides = [
  { id: "actor", label: "By this admin" },
  { id: "account_id", label: "On this account" },
] as const

function Lines({
  accountId,
  side,
  emails,
}: {
  accountId: string
  side: (typeof sides)[number]["id"]
  emails: Map<string, string>
}) {
  const [lines, setLines] = useState<AuditLine[] | null>()
  const [changes, setChanges] = useState(0)
  useRealtimeChange(() => setChanges((count) => count + 1), ["activity"])
  useEffect(() => {
    const controller = new AbortController()
    const filter =
      side === "actor" ? { actor: accountId } : { account_id: accountId }
    sendAdminRequest(
      { action: "audit", ...filter, limit: 100, background: true },
      auditPage,
      controller.signal
    ).then(
      ({ items }) =>
        setLines(items.filter((line) => !isView(line.event)).slice(0, 20)),
      () => {
        if (!controller.signal.aborted) setLines((shown) => shown ?? null)
      }
    )
    return () => controller.abort()
  }, [accountId, side, changes])

  if (!lines?.length)
    return (
      <Text role="status" className="text-wefit-text-secondary">
        {lines === undefined
          ? "Loading activity…"
          : lines === null
            ? "Activity is currently unavailable."
            : "Nothing recorded yet."}
      </Text>
    )

  return (
    <Group className="flex flex-col">
      {lines.map((line) => {
        const { label, icon: Icon } = eventCopy(line.event)
        const other = side === "actor" ? line.account_id : line.actor
        return (
          <Item
            key={line.id}
            className="rounded-none border-b-[#91b2a540] px-0"
          >
            <ItemMedia>
              <Icon aria-hidden="true" className="size-5 text-[#a2f5b4]" />
            </ItemMedia>
            <ItemContent>
              <ItemTitle className="text-wefit-white">{label}</ItemTitle>
              <ItemDescription className="wrap-anywhere text-wefit-text-secondary">
                {other ? (emails.get(other) ?? other) : "Themselves"}
              </ItemDescription>
              <ItemDescription className="text-wefit-text-secondary">
                {formatAdminDateTime(line.at)}
              </ItemDescription>
            </ItemContent>
          </Item>
        )
      })}
    </Group>
  )
}

export function StaffEntry({
  account,
  viewer,
  emails,
  close,
  onAction,
  onSendAgain,
  onCancelInvitation,
}: {
  account: UserAccount
  viewer: UserViewer
  emails: Map<string, string>
  close: () => void
  onAction: (action: UserAction) => void
  onSendAgain: (invitation: Invitation) => void
  onCancelInvitation: (invitation: Invitation) => void
}) {
  const superAdmin = viewer?.role === "Super Admin"
  const invitation = useInvitation(account, superAdmin)
  const open =
    invitation && invitation.status !== "accepted" ? invitation : undefined
  const actions =
    invitation === undefined
      ? []
      : availableUserActions(account, viewer).filter(
          (action) =>
            action !== "give_staff_admin" &&
            !(open && needsAcceptance.has(action))
        )
  const invited =
    invitation === undefined
      ? "Checking…"
      : invitation
        ? (stateLabels[invitation.status] ?? invitation.status)
        : "Not invited"

  return (
    <RecordPanel
      title="Staff details"
      closeLabel="Close staff details"
      close={close}
      heading={account.email || "Email unavailable"}
      badges={<UserStatusBadge status={account.status} />}
      alert={account.damaged ? usersMessage("record_damaged") : undefined}
      details={[
        {
          label: "Roles",
          value: displayRoles(staffRoles(account.roles)),
          icon: Shield,
        },
        {
          label: "Created (WAT)",
          value: formatAdminDateTime(account.created_at),
          icon: CalendarDays,
        },
        ...(superAdmin
          ? [{ label: "Invitation", value: invited, icon: Mail }]
          : []),
        {
          label: "Waitlist",
          value: account.joined_waitlist ? "Joined" : "Not joined",
          icon: Users,
        },
      ]}
    >
      {actions.length > 0 && (
        <SheetFooter className={footerClassName}>
          <Heading level={3} className="text-lg font-bold">
            Account actions
          </Heading>
          <Text elementType="p" className="text-sm text-wefit-text-secondary">
            Removing a role ends their sessions and keeps the account.
          </Text>
          {open && (
            <>
              <PillPrimaryAction onPress={() => onSendAgain(open)}>
                Send again
              </PillPrimaryAction>
              <PillPrimaryAction
                onPress={() => onCancelInvitation(open)}
                className={dangerButtonClassName}
              >
                Cancel invitation
              </PillPrimaryAction>
            </>
          )}
          {actions.map((action) => (
            <PillPrimaryAction
              key={action}
              onPress={() => onAction(action)}
              className={
                action === "delete" ? dangerButtonClassName : undefined
              }
            >
              {action === "delete"
                ? "Delete account"
                : userActionCopy[action].label}
            </PillPrimaryAction>
          ))}
        </SheetFooter>
      )}
      {superAdmin && (
        <Group className="flex flex-col gap-3 border-t border-[#91b2a580] pt-3">
          <Heading level={3} className="text-lg font-bold">
            Recent activity
          </Heading>
          <Tabs className="gap-3">
            <TabsList aria-label="Recent activity" className={tabListClassName}>
              {sides.map((side) => (
                <TabsTrigger
                  key={side.id}
                  id={side.id}
                  className={tabClassName}
                >
                  {side.label}
                </TabsTrigger>
              ))}
            </TabsList>
            {sides.map((side) => (
              <TabsContent key={side.id} id={side.id}>
                <Lines accountId={account.id} side={side.id} emails={emails} />
              </TabsContent>
            ))}
          </Tabs>
        </Group>
      )}
    </RecordPanel>
  )
}
