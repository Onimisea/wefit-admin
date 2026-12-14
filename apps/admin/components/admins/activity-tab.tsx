"use client"

import { Button } from "@workspace/ui/components/button"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import {
  DataTable,
  type DataTableColumn,
} from "@workspace/ui/components/data-table"
import { cn } from "@workspace/ui/lib/utils"
import {
  Activity,
  CalendarDays,
  Copy,
  FileText,
  RefreshCw,
  UserRound,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "react-toastify"

import { useRealtimeChange } from "@/components/realtime/realtime-provider"
import { Group, Text } from "@/components/overview/overview-aria"
import {
  auditPage,
  auditRange,
  auditSort,
  type AdminRequest,
  type AuditLine,
  type AuditPage,
  type AuditRange,
} from "@/lib/admins-contract"
import { formatAdminDateTime, sinceFor } from "@/lib/admins-dates"
import { userPageSize, userPageSizes } from "@/lib/users-contract"

import { auditEvents, eventCopy } from "./activity-events"
import { adminsIssue, adminsMessage, sendAdminRequest } from "./admins-client"
import { AdminsMetrics } from "./admins-metrics"
import { badgeClassName, stateStyles } from "./admins-styles"
import { ListNotice, RecordPanel, RecordSheet } from "./record-panel"
import { StateBadge } from "./state-badge"
import { useAdminList } from "./use-admin-list"

type Query = Pick<
  Extract<AdminRequest, { action: "audit" }>,
  "search" | "event"
> & {
  range: AuditRange
  page: number
  limit: (typeof userPageSizes)[number]
  sort: ReturnType<typeof auditSort.parse>
}

const events = [
  { value: "all", label: "All events" },
  ...Object.entries(auditEvents)
    .map(([value, { label }]) => ({ value, label }))
    .sort((one, two) => one.label.localeCompare(two.label)),
]
const periods = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "Last 30 days" },
  { value: "all", label: "All time" },
]
const sorts = {
  "-at": { id: "at", desc: true, label: "Newest first" },
  at: { id: "at", desc: false, label: "Oldest first" },
  event: { id: "event", desc: false, label: "Event A to Z" },
  "-event": { id: "event", desc: true, label: "Event Z to A" },
} as const
const detailsId = "activity-details"

type Person = { title: string; id: string | null }

function subjectOf(line: AuditLine, emails: Map<string, string>): Person {
  const id = line.account_id
  if (!id) return { title: "—", id }
  const entry = line.event.startsWith("waitlist_entry")
  return {
    title: emails.get(id) ?? (entry ? "Waitlist entry" : "Account"),
    id,
  }
}

function actorOf(line: AuditLine, emails: Map<string, string>): Person {
  const { actor, account_id } = line
  if (!actor)
    return { title: account_id ? "The account itself" : "—", id: null }
  if (actor.startsWith("terminal:"))
    return { title: `Terminal: ${actor.slice(9)}`, id: null }
  return { title: emails.get(actor) ?? "Account", id: actor }
}

function copyId(id: string) {
  navigator.clipboard.writeText(id).then(
    () => toast.success("ID copied"),
    () => toast.error("The ID could not be copied.")
  )
}

/** Who, with their ID and a way to take it elsewhere. */
function identity({ title, id }: Person, copyLabel: string) {
  return (
    <Group className="flex min-w-0 flex-col">
      <Text className="wrap-anywhere">{title}</Text>
      {id && (
        <Group className="flex min-w-0 items-center gap-1">
          <Text className="text-xs wrap-anywhere text-wefit-text-secondary">
            ID: {id}
          </Text>
          <Button
            variant="ghost"
            size="icon"
            aria-label={copyLabel}
            onClick={(event) => event.stopPropagation()}
            onPress={() => copyId(id)}
            className="focus-visible:wefit-focus! size-11 shrink-0 rounded-full"
          >
            <Copy aria-hidden="true" />
          </Button>
        </Group>
      )}
    </Group>
  )
}

function eventBadge(name: string) {
  const { label, icon: Icon, tone } = eventCopy(name)
  return (
    <Text className={cn(badgeClassName, stateStyles[tone])}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {label}
    </Text>
  )
}

function columnsFor(emails: Map<string, string>): DataTableColumn<AuditLine>[] {
  return [
    {
      id: "at",
      accessorKey: "at",
      header: "At",
      enableHiding: false,
      cell: ({ row }) => formatAdminDateTime(row.original.at),
    },
    {
      id: "event",
      accessorKey: "event",
      header: "Event",
      sortDescFirst: false,
      cell: ({ row }) => (
        <Group className="flex flex-wrap gap-1">
          {eventBadge(row.original.event)}
          {row.original.damaged && <StateBadge state="damaged" />}
        </Group>
      ),
    },
    {
      id: "account",
      header: "Account",
      enableSorting: false,
      cell: ({ row }) =>
        identity(subjectOf(row.original, emails), "Copy account ID"),
    },
    {
      id: "actor",
      header: "Actor",
      enableSorting: false,
      cell: ({ row }) =>
        identity(actorOf(row.original, emails), "Copy actor ID"),
    },
  ]
}

/** How much was recorded: in all, this week and today. */
function useActivityCounts() {
  const [counts, setCounts] = useState<(number | undefined)[]>([])
  const mounted = useRef(true)

  async function load() {
    const now = Date.now()
    const totals = await Promise.all(
      (["all", "week", "today"] as const).map((range) =>
        sendAdminRequest(
          { action: "audit", since: sinceFor(range, now), background: true },
          auditPage
        ).then(
          (page) => page.pagination.total,
          () => undefined
        )
      )
    )
    if (mounted.current) setCounts(totals)
  }

  const first = useRef(() => void load())
  useEffect(() => {
    mounted.current = true
    first.current()
    return () => {
      mounted.current = false
    }
  }, [])

  useRealtimeChange(() => void load(), ["activity"])

  return { counts, refresh: () => void load() }
}

export function ActivityTab({ emails }: { emails: Map<string, string> }) {
  // Later pages are read up to where the first one was, so that lines do not shift.
  const asOf = useRef<string>(undefined)
  const { counts, refresh } = useActivityCounts()
  const list = useAdminList<AuditLine, AuditPage, Query>({
    initialQuery: {
      range: "month",
      page: 1,
      limit: userPageSizes[0],
      sort: "-at",
    },
    read: async ({ range, ...query }, signal) => {
      const result = await sendAdminRequest(
        {
          ...query,
          action: "audit",
          since: sinceFor(range, Date.now()),
          until: query.page > 1 ? asOf.current : undefined,
        },
        auditPage,
        signal
      )
      if (query.page === 1) asOf.current = result.as_of
      return result
    },
    issueOf: adminsIssue,
    // Reading the log is recorded but not announced, so this cannot feed itself.
    topics: ["activity"],
    keepOpen: true,
  })
  const { page, issue, busy, query, disabled, drawer } = list
  const open = drawer?.item

  return (
    <Group className="flex min-w-0 flex-col gap-4">
      <AdminsMetrics
        title="Platform activity"
        icon={Activity}
        metrics={[
          { label: "Total events", value: counts[0] },
          { label: "This week", value: counts[1] },
          { label: "Today", value: counts[2] },
        ]}
      />
      <Group className="flex flex-wrap items-center gap-3">
        {/* Not one of the table's menus: they do not scroll, and this list is long. */}
        <NativeSelect
          aria-label="Filter by event"
          className="max-sm:w-full"
          value={query.event ?? "all"}
          disabled={busy || disabled}
          onChange={({ target }) =>
            void list.change({
              event: target.value === "all" ? undefined : target.value,
            })
          }
        >
          {events.map(({ value, label }) => (
            <NativeSelectOption key={value} value={value}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
        <Button
          variant="lime-outline"
          isDisabled={busy || disabled}
          className="min-h-11 w-full gap-2 rounded-full sm:w-auto"
          onPress={() => {
            void list.change({})
            refresh()
          }}
        >
          <RefreshCw aria-hidden="true" />
          Refresh
        </Button>
      </Group>
      <DataTable
        label="Activity"
        data={page?.items}
        columns={columnsFor(emails)}
        getRowId={(row) => row.id}
        getRowLabel={(row) =>
          `${eventCopy(row.event).label}, ${formatAdminDateTime(row.at)}`
        }
        busy={busy}
        disabled={disabled}
        empty="No activity matches."
        notice={
          busy && !page ? (
            <Text role="status" className="text-wefit-text-secondary">
              Loading activity…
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
          label: "Search activity",
          placeholder: "Search events, emails or IDs",
          value: query.search ?? "",
          maxLength: 254,
          onSubmit: (search) =>
            void list.change({ search: search || undefined }),
        }}
        filters={[
          {
            label: "Filter by period",
            value: query.range,
            options: periods,
            onChange: (range) =>
              void list.change({ range: auditRange.parse(range) }),
          },
        ]}
        sorting={{
          order: sorts[query.sort],
          options: Object.values(sorts),
          onChange: ({ id, desc }) =>
            void list.change({
              sort: auditSort.parse(`${desc ? "-" : ""}${id}`),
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
          column: "at",
          dialogId: detailsId,
          activeId: drawer?.open ? drawer.item.id : undefined,
          onOpen: list.open,
        }}
      />

      {drawer && open && (
        <RecordSheet
          id={detailsId}
          open={drawer.open}
          onClose={list.close}
          onClosed={list.dismiss}
        >
          <RecordPanel
            title="Activity details"
            closeLabel="Close activity details"
            close={list.close}
            badges={eventBadge(open.event)}
            alert={open.damaged ? adminsMessage("record_damaged") : undefined}
            details={[
              {
                label: "At (WAT)",
                value: formatAdminDateTime(open.at),
                icon: CalendarDays,
              },
              {
                label: "Account",
                value: identity(subjectOf(open, emails), "Copy account ID"),
                icon: UserRound,
              },
              {
                label: "Actor",
                value: identity(actorOf(open, emails), "Copy actor ID"),
                icon: UserRound,
              },
              {
                label: "Event",
                value: eventCopy(open.event).label,
                icon: Activity,
              },
              {
                label: "Details",
                value: eventCopy(open.event).detail,
                icon: FileText,
              },
            ]}
          />
        </RecordSheet>
      )}
    </Group>
  )
}
