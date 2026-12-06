"use client"

import { Button } from "@workspace/ui/components/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"
import { CalendarDays } from "lucide-react"

import { Group, Text } from "@/components/overview/overview-aria"
import {
  formatWaitlistDate,
  type WaitlistEntry,
  type WaitlistStatus,
} from "@/lib/waitlist-contract"

export const waitlistStatusLabel = {
  confirmed: "Awaiting group",
  joined_group: "Joined group",
} satisfies Record<WaitlistStatus, string>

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

export function WaitlistTable({
  entries,
  selectedId,
  select,
  busy,
  empty,
}: {
  entries: WaitlistEntry[]
  selectedId?: string
  select: (entry: WaitlistEntry) => void
  busy: boolean
  empty: string
}) {
  return (
    <Group
      aria-label="Waitlist entries"
      aria-busy={busy}
      tabIndex={0}
      className="focus-visible:wefit-focus desktop-lg:max-h-[20.4rem] max-h-[19.85rem] min-w-0 [scrollbar-width:thin] [scrollbar-color:#70837b_#122c26] overflow-auto overscroll-contain pr-1.5 [&>[data-slot=table-container]]:overflow-visible"
    >
      <Table
        aria-label="Waitlist entries"
        className="desktop-lg:text-lg min-w-140 table-fixed border-separate border-spacing-x-0 border-spacing-y-0 text-sm"
      >
        <TableHeader className="sticky top-0 z-10 bg-[#0c3027] [&_tr]:border-0">
          <TableRow className="desktop-lg:[&_th]:px-6 hover:bg-transparent [&_th]:h-11 [&_th]:border-y [&_th]:border-(--overview-line) [&_th]:px-3 [&_th]:font-bold [&_th]:text-white">
            <TableHead scope="col" className="w-[31%] rounded-l-xl border-l">
              Full name
            </TableHead>
            <TableHead scope="col" className="w-[25%]">
              WhatsApp number
            </TableHead>
            <TableHead scope="col" className="w-[21%]">
              Status
            </TableHead>
            <TableHead scope="col" className="w-[23%] rounded-r-xl border-r">
              Signed up (WAT)
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="before:table-row before:h-2 before:content-['']">
          {entries.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={4}
                className="px-3 py-4 whitespace-normal text-wefit-text-secondary"
              >
                <Text role="status">{empty}</Text>
              </TableCell>
            </TableRow>
          )}
          {entries.map((entry) => {
            const selected = entry.id === selectedId
            return (
              <TableRow
                key={entry.id}
                data-state={selected ? "selected" : undefined}
                onClick={() => select(entry)}
                className={cn(
                  "cursor-pointer bg-white/[.025] hover:bg-[#164a36] data-[state=selected]:bg-[#134f37]",
                  "desktop-lg:[&_td]:px-6 [&_td]:h-[2.85rem] [&_td]:border-b [&_td]:border-(--overview-line) [&_td]:px-3 [&_td]:py-0.5",
                  "[&_td:first-child]:rounded-l-xl [&_td:first-child]:border-l-[5px] [&_td:first-child]:border-l-transparent [&_td:last-child]:rounded-r-xl",
                  selected && "[&_td:first-child]:border-l-[#c8f83b]"
                )}
              >
                <TableCell>
                  <Button
                    variant="ghost"
                    aria-label={`View ${entry.full_name}`}
                    aria-expanded={selected}
                    aria-controls={selected ? "waitlist-entry" : undefined}
                    onClick={(event) => event.stopPropagation()}
                    onPress={() => select(entry)}
                    className="focus-visible:wefit-focus! desktop-lg:text-lg h-auto min-h-10 w-full justify-start py-1.5 pr-0 pl-0 text-left text-sm leading-tight font-normal whitespace-normal hover:bg-transparent aria-expanded:bg-transparent data-hovered:bg-transparent"
                  >
                    {entry.full_name}
                  </Button>
                </TableCell>
                <TableCell>{entry.whatsapp_number}</TableCell>
                <TableCell>
                  <WaitlistStatusBadge status={entry.status} />
                </TableCell>
                <TableCell>
                  <Text className="flex items-center gap-2">
                    <CalendarDays
                      aria-hidden="true"
                      className="size-5 shrink-0 text-wefit-lime"
                    />
                    {formatWaitlistDate(entry.created_at)}
                  </Text>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </Group>
  )
}
