"use client"

import type { DataTableColumn } from "@workspace/ui/components/data-table"
import { cn } from "@workspace/ui/lib/utils"

import { Text } from "@/components/overview/overview-aria"
import type { UserAccount } from "@/lib/users-contract"

export const userStatusLabels = {
  active: "Active",
  suspended: "Suspended",
  deceased: "Deceased",
}
export const userRoleLabels = {
  super_admin: "Super admin",
  staff_admin: "Staff admin",
}
const statusStyles = {
  active: "bg-wefit-lime/15 text-wefit-lime",
  suspended: "bg-wefit-coral/15 text-wefit-coral",
}

export const usersSortOrders = {
  "-created": { id: "created_at", desc: true, label: "Newest signups" },
  created: { id: "created_at", desc: false, label: "Oldest signups" },
  email: { id: "email", desc: false, label: "Email A to Z" },
  "-email": { id: "email", desc: true, label: "Email Z to A" },
} as const

// The API also works out "member" and "user". They are shown, but cannot be filtered or given.
const roleNames: Record<string, string> = {
  ...userRoleLabels,
  member: "Member",
  user: "User",
}

export function displayRoles(roles: string[]) {
  return (
    roles
      .map((role) =>
        Object.hasOwn(roleNames, role)
          ? roleNames[role]
          : role || "Unnamed role"
      )
      .join(", ") || "None"
  )
}

export function UserStatusBadge({ status }: Pick<UserAccount, "status">) {
  const label = Object.hasOwn(userStatusLabels, status)
    ? userStatusLabels[status as keyof typeof userStatusLabels]
    : status || "Unknown"
  const variant = Object.hasOwn(statusStyles, status)
    ? statusStyles[status as keyof typeof statusStyles]
    : "bg-wefit-white/10 text-wefit-white"
  return (
    <Text
      className={cn(
        "inline-flex max-w-full rounded-full px-3 py-1 text-sm font-bold wrap-anywhere",
        variant
      )}
    >
      {label}
    </Text>
  )
}

export function UserWaitlistBadge({
  joined_waitlist,
}: Pick<UserAccount, "joined_waitlist">) {
  return (
    <Text
      className={cn(
        "inline-flex rounded-full px-3 py-1 text-sm font-bold",
        joined_waitlist
          ? "bg-wefit-lime/15 text-wefit-lime"
          : "bg-wefit-white/10 text-wefit-white"
      )}
    >
      {joined_waitlist ? "Joined" : "Not joined"}
    </Text>
  )
}

export const usersColumns: DataTableColumn<UserAccount>[] = [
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
    cell: ({ row }) => <UserStatusBadge status={row.original.status} />,
  },
  {
    id: "roles",
    accessorKey: "roles",
    header: "Roles",
    enableSorting: false,
    cell: ({ row }) => (
      <Text className="wrap-anywhere">{displayRoles(row.original.roles)}</Text>
    ),
  },
  {
    id: "joined_waitlist",
    accessorKey: "joined_waitlist",
    header: "Waitlist",
    enableSorting: false,
    cell: ({ row }) => (
      <UserWaitlistBadge joined_waitlist={row.original.joined_waitlist} />
    ),
  },
]
