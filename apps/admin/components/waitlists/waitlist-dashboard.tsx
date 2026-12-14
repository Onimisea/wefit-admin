"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  DataTable,
  type DataTableSelection,
} from "@workspace/ui/components/data-table"
import { SheetContent } from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { useMemo, useRef, useState } from "react"

import { Group, Text } from "@/components/overview/overview-aria"
import { glowingPanelBackground } from "@/components/overview/overview-classes"
import {
  useDashboardRefresh,
  useRealtimeChange,
} from "@/components/realtime/realtime-provider"
import type { Overview } from "@/lib/overview-contract"
import {
  defaultWaitlistPageSize,
  waitlistPage,
  waitlistPageSize,
  waitlistPageSizes,
  waitlistSearchMaxLength,
  waitlistStatus,
  waitlistStatusLabel,
  type WaitlistEntry,
  type WaitlistPage,
  type WaitlistPageSize,
  type WaitlistSort,
  type WaitlistStatus,
} from "@/lib/waitlist-contract"

import { WaitlistAdmissionDialog } from "./waitlist-admission-dialog"
import { WaitlistCorrectionDialog } from "./waitlist-correction-dialog"
import { WaitlistDeleteDialog } from "./waitlist-delete-dialog"
import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"
import { WaitlistEntryPanel } from "./waitlist-entry"
import { WaitlistMetrics } from "./waitlist-metrics"
import { waitlistColumns, waitlistSortOptions } from "./waitlist-table"

const statusOptions = [
  { value: "all", label: "All statuses" },
  { value: "confirmed", label: waitlistStatusLabel.confirmed },
  { value: "joined_group", label: waitlistStatusLabel.joined_group },
] as const

const quietFailures = new Set(["forbidden", "session_expired"])
const initialVisibility = { email: false }
const defaultSort = waitlistSortOptions[0].value
const waitlistSortIndex = {
  "-created": 0,
  created: 1,
  email: 2,
  "-email": 3,
} as const satisfies Record<WaitlistSort, number>

type ListQuery = {
  page: number
  limit: WaitlistPageSize
  sort: WaitlistSort
  status?: WaitlistStatus
  search?: string
}

export function WaitlistDashboard({
  initial,
  metrics,
  canAdmit = false,
  canDelete = false,
  canCorrect = false,
}: {
  initial: { page: WaitlistPage | null; error: string | null; asOf: number }
  metrics: Overview["waitlist"] | undefined
  canAdmit?: boolean
  canDelete?: boolean
  canCorrect?: boolean
}) {
  const refreshDashboard = useDashboardRefresh() ?? (() => {})
  const [page, setPage] = useState(initial.page)
  const [unfilteredPage, setUnfilteredPage] = useState(initial.page)
  const [serverPage, setServerPage] = useState(initial.page)
  const [issue, setIssue] = useState(initial.error)
  const [query, setQuery] = useState<ListQuery>({
    page: initial.page?.pagination.page ?? 1,
    limit: initial.page?.pagination.limit ?? defaultWaitlistPageSize,
    sort: defaultSort,
  })
  const [failedQuery, setFailedQuery] = useState<ListQuery>()
  const [rowSelection, setRowSelection] = useState<DataTableSelection>({})
  const [selected, setSelected] = useState<WaitlistEntry>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [admissionOpen, setAdmissionOpen] = useState(false)
  const [correcting, setCorrecting] = useState<WaitlistEntry>()
  const [deleting, setDeleting] = useState<WaitlistEntry>()
  const [deletedIds, setDeletedIds] = useState(() => new Set<string>())
  const [announcement, setAnnouncement] = useState("")
  const joined = metrics?.joined_group.value
  const [admissions, setAdmissions] = useState({ baseline: joined, count: 0 })
  const activeLoad = useRef<{ controller: AbortController; quiet: boolean }>(
    undefined
  )

  if (serverPage !== initial.page) {
    setServerPage(initial.page)
    if (initial.page) setUnfilteredPage(initial.page)
  }
  if (admissions.baseline !== joined)
    setAdmissions({ baseline: joined, count: 0 })

  const items = useMemo(
    () => page?.items.filter((entry) => !deletedIds.has(entry.id)),
    [page, deletedIds]
  )
  const snapshot = unfilteredPage && {
    ...unfilteredPage,
    items: unfilteredPage.items.filter((entry) => !deletedIds.has(entry.id)),
  }
  const signIn = issue === "session_expired"
  const forbidden = issue === "forbidden"
  const joinedTotal =
    joined === undefined ? undefined : joined + admissions.count
  const sortOrder = waitlistSortOptions[waitlistSortIndex[query.sort]]

  function openEntry(entry: WaitlistEntry) {
    setSelected(entry)
    setDrawerOpen(true)
  }

  async function load(
    next: ListQuery,
    { quiet = false, preserveSelection = false, openMatch = false } = {}
  ) {
    const pending = activeLoad.current
    if (pending && (quiet || !pending.quiet)) return
    pending?.controller.abort()
    const controller = new AbortController()
    activeLoad.current = { controller, quiet }
    if (!quiet) {
      setBusy(true)
      setIssue(null)
    }

    // Only what the person asked for is recorded as a view. A read that keeps their place
    // follows a live change or one of their actions, which are recorded already.
    const fetchPage = (pageNumber: number, own = quiet || preserveSelection) =>
      sendWaitlistRequest(
        {
          ...next,
          action: "list",
          background: own || undefined,
          page: pageNumber,
          sort: next.sort === defaultSort ? undefined : next.sort,
        },
        waitlistPage,
        controller.signal
      )

    try {
      let result = await fetchPage(next.page)
      if (controller.signal.aborted) return
      const lastPage = Math.max(1, result.pagination.total_pages)
      if (next.page > lastPage) result = await fetchPage(lastPage, true)
      if (controller.signal.aborted) return

      setPage(result)
      if (!next.status && !next.search && result.pagination.page === 1)
        setUnfilteredPage(result)
      setQuery({
        ...next,
        page: result.pagination.page,
        limit: result.pagination.limit,
      })
      if (!quiet) setFailedQuery(undefined)
      if (next.status !== query.status || next.search !== query.search)
        setRowSelection({})
      if (openMatch && result.pagination.total === 1 && result.items[0]) {
        openEntry(result.items[0])
      } else if (preserveSelection) {
        setSelected((entry) => result.items.find((row) => row.id === entry?.id))
      } else {
        setDrawerOpen(false)
        setSelected(undefined)
      }
    } catch (error) {
      if (controller.signal.aborted) return
      const code = waitlistIssue(error)
      if (quiet && !quietFailures.has(code)) return
      if (!quiet) setFailedQuery(next)
      setIssue(code)
      if (quietFailures.has(code)) {
        setPage(null)
        setUnfilteredPage(null)
        setSelected(undefined)
        setRowSelection({})
      }
    } finally {
      if (!controller.signal.aborted) {
        activeLoad.current = undefined
        if (!quiet) setBusy(false)
      }
    }
  }

  useRealtimeChange(
    () => void load(query, { preserveSelection: true, quiet: true }),
    ["waitlist"]
  )

  function clearSelectedRow(id: string) {
    setRowSelection((current) => {
      if (!current[id]) return current
      const next = { ...current }
      delete next[id]
      return next
    })
  }

  function applyAdmission(updated: WaitlistEntry) {
    setAdmissionOpen(false)
    setSelected(updated)
    function updatePage(current: WaitlistPage | null, filter?: WaitlistStatus) {
      return (
        current && {
          ...current,
          items: current.items.flatMap((row) => {
            if (row.id !== updated.id) return [row]
            return !filter || updated.status === filter ? [updated] : []
          }),
        }
      )
    }
    setPage((current) => updatePage(current, query.status))
    setUnfilteredPage((current) => updatePage(current))
    setAdmissions((current) => ({ ...current, count: current.count + 1 }))
    setAnnouncement("Entry marked as joined.")
    refreshDashboard()
    if (query.status) {
      if (query.status !== updated.status) clearSelectedRow(updated.id)
      void load(query, { preserveSelection: true })
    }
  }

  function applyCorrection(updated: WaitlistEntry) {
    setCorrecting(undefined)
    setSelected(updated)
    const corrected = (current: WaitlistPage | null) =>
      current && {
        ...current,
        items: current.items.map((row) =>
          row.id === updated.id ? updated : row
        ),
      }
    setPage(corrected)
    setUnfilteredPage(corrected)
    setAnnouncement("Entry updated.")
    refreshDashboard()
  }

  function refreshStale(code: string) {
    setCorrecting(undefined)
    setAdmissionOpen(false)
    setDeleting(undefined)
    setAnnouncement(waitlistMessage(code))
    void load(query, { preserveSelection: true })
  }

  function applyDelete(entry: WaitlistEntry) {
    setDeletedIds((current) => new Set(current).add(entry.id))
    clearSelectedRow(entry.id)
    setDeleting(undefined)
    setDrawerOpen(false)
    setAnnouncement("Waitlist entry deleted.")
    refreshDashboard()
    void load(query, { quiet: true })
  }

  return (
    <Group className="min-w-0">
      <Group className="desktop-lg:gap-5 flex min-w-0 flex-col gap-4">
        <WaitlistMetrics
          metrics={metrics}
          snapshot={snapshot}
          asOf={initial.asOf}
          joinedTotal={joinedTotal}
        />

        <DataTable
          label="Waitlist entries"
          data={items}
          columns={waitlistColumns}
          getRowId={(entry) => entry.id}
          getRowLabel={(entry) => entry.full_name}
          initialVisibility={initialVisibility}
          busy={busy}
          disabled={signIn || forbidden}
          empty={
            query.search || query.status
              ? "No matching waitlist entries."
              : "No waitlist entries to show."
          }
          notice={
            issue && (
              <Group className="flex flex-wrap items-center gap-3">
                <Text role="alert" className="text-sm text-wefit-danger">
                  {waitlistMessage(issue)}
                </Text>
                {signIn ? (
                  <LinkButton href="/signin" variant="lime-outline">
                    Sign in
                  </LinkButton>
                ) : (
                  !forbidden && (
                    <Button
                      variant="lime-outline"
                      onPress={() => void load(failedQuery ?? query)}
                    >
                      Retry
                    </Button>
                  )
                )}
              </Group>
            )
          }
          search={{
            label: "Search waitlist",
            placeholder: "Name, email, or WhatsApp number",
            maxLength: waitlistSearchMaxLength,
            value: query.search ?? "",
            onSubmit: (value) => {
              const search = /^[+]?\d[\d ()-]*$/.test(value)
                ? value.replace(/[ ()-]/g, "")
                : value
              void load(
                { ...query, page: 1, search: search || undefined },
                { openMatch: !!search }
              )
            },
          }}
          filters={[
            {
              label: "Filter by waitlist status",
              value: query.status ?? "all",
              options: statusOptions,
              onChange: (value) => {
                const status = waitlistStatus.safeParse(value)
                if (value === "all" || status.success)
                  void load({ ...query, page: 1, status: status.data })
              },
            },
          ]}
          sorting={{
            order: sortOrder,
            options: waitlistSortOptions,
            onChange: (order) => {
              const option = waitlistSortOptions.find(
                (candidate) =>
                  candidate.id === order.id && candidate.desc === order.desc
              )
              if (option) void load({ ...query, page: 1, sort: option.value })
            },
          }}
          pagination={{
            page: query.page,
            size: query.limit,
            sizes: waitlistPageSizes,
            total: page?.pagination.total ?? 0,
            onChange: (nextPage, size) => {
              const limit = waitlistPageSize.safeParse(size)
              if (limit.success)
                void load({ ...query, page: nextPage, limit: limit.data })
            },
          }}
          selection={{ value: rowSelection, onChange: setRowSelection }}
          rowAction={{
            column: "full_name",
            activeId: selected?.id,
            dialogId: "waitlist-entry",
            onOpen: openEntry,
          }}
        />

        <Text role="status" className="sr-only">
          {announcement}
        </Text>
      </Group>

      {selected && (
        <SheetContent
          dialogId="waitlist-entry"
          animation={drawerOpen ? "open" : "closing"}
          isOpen={drawerOpen}
          onOpenChange={setDrawerOpen}
          onAnimationComplete={(phase) => {
            if (phase === "closing") setSelected(undefined)
          }}
          overlayClassName="bg-transparent"
          panelClassName="w-full max-w-[30rem] border-l border-[#6be1af66]"
          className={cn(
            glowingPanelBackground,
            "overflow-hidden p-5 font-sans text-white sm:p-7"
          )}
        >
          <WaitlistEntryPanel
            entry={selected}
            canAdmit={canAdmit}
            canDelete={canDelete}
            busy={busy}
            close={() => setDrawerOpen(false)}
            openAdmission={() => setAdmissionOpen(true)}
            openDelete={() => setDeleting(selected)}
            openCorrection={
              canCorrect ? () => setCorrecting(selected) : undefined
            }
          />
          {correcting && (
            <WaitlistCorrectionDialog
              key={correcting.id}
              entry={correcting}
              close={() => setCorrecting(undefined)}
              onCorrected={applyCorrection}
              onStale={refreshStale}
            />
          )}
          {admissionOpen && (
            <WaitlistAdmissionDialog
              key={selected.id}
              entry={selected}
              close={() => setAdmissionOpen(false)}
              onAdmitted={applyAdmission}
              onStale={refreshStale}
            />
          )}
          {deleting && (
            <WaitlistDeleteDialog
              entry={deleting}
              close={() => setDeleting(undefined)}
              onDeleted={applyDelete}
              onStale={refreshStale}
            />
          )}
        </SheetContent>
      )}
    </Group>
  )
}
