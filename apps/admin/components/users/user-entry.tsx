"use client"

import { Button } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import { PillPrimaryAction } from "@workspace/ui/components/pill-form-controls"
import { Separator } from "@workspace/ui/components/separator"
import { SheetFooter, SheetTitle } from "@workspace/ui/components/sheet"
import { CalendarDays, Fingerprint, Mail, Shield, X } from "lucide-react"

import { Group, Heading, Text } from "@/components/overview/overview-aria"
import { formatAdminDate, formatAdminTime } from "@/lib/admin-date"
import type { AdminViewer } from "@/lib/server/admin-viewer"
import type { UserAccount, UserAction } from "@/lib/users-contract"

import { userActionCopy } from "./user-action-dialog"
import { usersMessage } from "./users-client"
import { displayRoles, UserStatusBadge, UserWaitlistBadge } from "./users-table"

export type UserViewer =
  Pick<NonNullable<AdminViewer>, "user_id" | "role"> | undefined

export function availableUserActions(
  account: UserAccount,
  viewer: UserViewer
): UserAction[] {
  if (!viewer || account.damaged || account.id === viewer.user_id) return []
  const superAdmin = viewer.role === "Super Admin"
  const hasStaff = account.roles.includes("staff_admin")
  const hasSuper = account.roles.includes("super_admin")
  if (!superAdmin && (hasStaff || hasSuper)) return []

  const actions: UserAction[] = ["sign_out"]
  if (account.status === "active") actions.push("suspend")
  if (account.status === "suspended") actions.push("reactivate")
  if (account.status !== "deceased") actions.push("reset_authenticator")
  if (superAdmin) {
    if (account.status === "active" && !hasStaff)
      actions.push("give_staff_admin")
    if (hasStaff) actions.push("remove_staff_admin")
    if (hasSuper) actions.push("remove_super_admin")
    if (account.status !== "deceased") actions.push("delete")
  }
  return actions
}

export function UserEntry({
  account,
  viewer,
  close,
  onAction,
}: {
  account: UserAccount
  viewer: UserViewer
  close: () => void
  onAction: (action: UserAction) => void
}) {
  const date = Date.parse(account.created_at)
  const email = account.email || "Email unavailable"
  const details = [
    { label: "Email", value: email, icon: Mail },
    { label: "Roles", value: displayRoles(account.roles), icon: Shield },
    {
      label: "Signed up",
      value: `${formatAdminDate(date)}, ${formatAdminTime(date)}`,
      icon: CalendarDays,
    },
    { label: "Account ID", value: account.id, icon: Fingerprint },
  ]
  const actions = availableUserActions(account, viewer)

  return (
    <Card className="h-full min-h-0 min-w-0 gap-4 rounded-none bg-transparent p-0 text-wefit-white ring-0">
      <Group className="flex shrink-0 items-start justify-between gap-3">
        <SheetTitle
          level={2}
          className="font-heading text-2xl leading-tight font-bold"
        >
          User details
        </SheetTitle>
        <Button
          aria-label="Close user details"
          autoFocus
          variant="ghost"
          size="icon"
          onPress={close}
          className="focus-visible:wefit-focus! -mt-1 -mr-2 size-11 hover:bg-white/10"
        >
          <X aria-hidden="true" className="size-6" />
        </Button>
      </Group>
      <Group className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain pe-1">
        <Group className="flex flex-col items-start gap-3">
          <Heading
            level={3}
            className="desktop-lg:text-[1.75rem] text-xl leading-tight font-bold wrap-anywhere"
          >
            {email}
          </Heading>
          <Group className="flex flex-wrap gap-2">
            <UserStatusBadge status={account.status} />
            <UserWaitlistBadge joined_waitlist={account.joined_waitlist} />
          </Group>
          {account.damaged && (
            <Text role="alert" className="text-wefit-coral">
              {usersMessage("record_damaged")}
            </Text>
          )}
        </Group>
        <Separator className="bg-[#91b2a580]" />
        <Group aria-label="Account details" className="flex flex-col gap-3">
          {details.map(({ label, value, icon: Icon }) => (
            <Group
              key={label}
              className="desktop-lg:gap-6 grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-4"
            >
              <Icon
                aria-hidden="true"
                className="desktop-lg:size-8 size-7 text-[#a2f5b4]"
              />
              <Group className="desktop-lg:text-lg flex min-w-0 flex-col gap-0.5 leading-snug">
                <Text className="font-bold">{label}</Text>
                <Text className="wrap-anywhere">{value}</Text>
              </Group>
            </Group>
          ))}
        </Group>

        {actions.length > 0 && (
          <SheetFooter className="mt-0 flex flex-col gap-3 border-t border-[#91b2a580] pt-3">
            {actions.map((action) => (
              <PillPrimaryAction
                key={action}
                onPress={() => onAction(action)}
                className={
                  action === "delete"
                    ? "border border-wefit-coral/45 bg-transparent text-wefit-coral hover:bg-red-700 hover:text-wefit-white focus:bg-red-700 focus:text-wefit-white"
                    : undefined
                }
              >
                {userActionCopy[action].label}
              </PillPrimaryAction>
            ))}
          </SheetFooter>
        )}
      </Group>
    </Card>
  )
}
