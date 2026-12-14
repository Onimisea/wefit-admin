"use client"

import type {
  DataTableColumn,
  DataTableOrder,
} from "@workspace/ui/components/data-table"
import { cn } from "@workspace/ui/lib/utils"
import { CalendarDays } from "lucide-react"

import { Text } from "@/components/overview/overview-aria"
import {
  formatWaitlistDate,
  waitlistStatusLabel,
  type WaitlistEntry,
  type WaitlistSort,
  type WaitlistStatus,
} from "@/lib/waitlist-contract"

export const waitlistSortOptions = [
  { value: "-created", id: "created_at", desc: true, label: "Newest signups" },
  { value: "created", id: "created_at", desc: false, label: "Oldest signups" },
  { value: "email", id: "email", desc: false, label: "Email A to Z" },
  { value: "-email", id: "email", desc: true, label: "Email Z to A" },
] as const satisfies readonly (DataTableOrder & {
  value: WaitlistSort
  label: string
})[]

export const waitlistColumns: DataTableColumn<WaitlistEntry>[] = [
  {
    id: "full_name",
    accessorKey: "full_name",
    header: "Full name",
    enableHiding: false,
    enableSorting: false,
    cell: ({ row }) => row.original.full_name,
  },
  {
    id: "whatsapp_number",
    accessorKey: "whatsapp_number",
    header: "WhatsApp number",
    enableSorting: false,
    cell: ({ row }) => <Text>{row.original.whatsapp_number}</Text>,
  },
  {
    id: "email",
    accessorKey: "email",
    header: "Email",
    sortDescFirst: false,
    cell: ({ row }) => <Text>{row.original.email}</Text>,
  },
  {
    id: "status",
    accessorKey: "status",
    header: "Status",
    enableSorting: false,
    cell: ({ row }) => (
      <WaitlistStatusBadge
        status={row.original.status}
        className="max-w-full text-center whitespace-normal"
      />
    ),
  },
  {
    id: "created_at",
    accessorKey: "created_at",
    header: "Signed up (WAT)",
    sortDescFirst: true,
    cell: ({ row }) => (
      <Text className="flex min-w-0 items-center gap-2">
        <CalendarDays
          aria-hidden="true"
          className="size-5 shrink-0 text-wefit-lime"
        />
        {formatWaitlistDate(row.original.created_at)}
      </Text>
    ),
  },
]

export function WaitlistStatusBadge({
  status,
  className,
}: {
  status: WaitlistStatus
  className?: string
}) {
  return (
    <Text
      className={cn(
        "desktop-lg:min-w-[8.5rem] desktop-lg:text-base inline-flex w-fit items-center justify-center rounded-full px-3.5 py-1 text-sm leading-tight font-bold whitespace-nowrap text-[#101e13]",
        status === "confirmed"
          ? "bg-[linear-gradient(120deg,#ffdc53,#ffe277)]"
          : "bg-[linear-gradient(120deg,#9ef9ab,#b0f7c7)]",
        className
      )}
    >
      {waitlistStatusLabel[status]}
    </Text>
  )
}
