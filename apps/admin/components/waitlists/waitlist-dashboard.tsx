"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import { FieldContent } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  pillFieldClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { Separator } from "@workspace/ui/components/separator"
import { SheetContent } from "@workspace/ui/components/sheet"
import { buttonColorTransition } from "@workspace/ui/lib/button-variants"
import { cn } from "@workspace/ui/lib/utils"
import { Search } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { Form } from "react-aria-components"

import { useReauthentication } from "@/components/auth/reauthentication"
import { Group, Text } from "@/components/overview/overview-aria"
import {
  useDashboardRefresh,
  useRealtimeChange,
} from "@/components/realtime/realtime-provider"
import { glowingPanelBackground } from "@/components/overview/overview-classes"
import type { Overview } from "@/lib/overview-contract"
import type { WaitlistPermissions } from "@/lib/server/waitlists"
import {
  matchesWaitlistEntry,
  waitlistPage,
  waitlistStatusLabel,
  type WaitlistEntry,
  type WaitlistPage,
  type WaitlistStatus,
} from "@/lib/waitlist-contract"

import { WaitlistAdmissionDialog } from "./waitlist-admission-dialog"
import { WaitlistDeleteDialog } from "./waitlist-delete-dialog"
import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"
import { WaitlistEntryPanel } from "./waitlist-entry"
import { WaitlistMetrics, waitlistNumbers } from "./waitlist-metrics"
import { WaitlistTable } from "./waitlist-table"

const filters = [
  { status: undefined, label: "All" },
  { status: "confirmed", label: waitlistStatusLabel.confirmed },
  { status: "joined_group", label: waitlistStatusLabel.joined_group },
] as const

const firstPage = { offset: 0, cursor: undefined }
const quietFailures = new Set([
  "forbidden",
  "session_expired",
  "reauthentication_required",
])
type Position = { offset: number; cursor?: string }

export function WaitlistDashboard({
  initial,
  metrics,
  permissions,
  canDelete = false,
}: {
  initial: { page: WaitlistPage | null; error: string | null; asOf: number }
  metrics: Overview["waitlist"]
  permissions?: WaitlistPermissions
  canDelete?: boolean
}) {
  const requestReauthentication = useReauthentication()
  const refreshDashboard = useDashboardRefresh() ?? (() => {})
  const [page, setPage] = useState(initial.page)
  const [unfilteredPage, setUnfilteredPage] = useState(initial.page)
  const [serverPage, setServerPage] = useState(initial.page)
  const [issue, setIssue] = useState(initial.error)
  const [status, setStatus] = useState<WaitlistStatus>()
  const [positions, setPositions] = useState<Position[]>([firstPage])
  const [selected, setSelected] = useState<WaitlistEntry>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")
  const [busy, setBusy] = useState(false)
  const [admissionOpen, setAdmissionOpen] = useState(false)
  const [deleting, setDeleting] = useState<WaitlistEntry>()
  const [deletedIds, setDeletedIds] = useState(() => new Set<string>())
  const [announcement, setAnnouncement] = useState("")
  const joined = metrics?.joined_group?.value
  const [admissions, setAdmissions] = useState({ baseline: joined, count: 0 })
  const requestInProgress = useRef(false)
  if (serverPage !== initial.page) {
    setServerPage(initial.page)
    if (initial.page) setUnfilteredPage(initial.page)
  }
  if (admissions.baseline !== joined)
    setAdmissions({ baseline: joined, count: 0 })
  const position = positions.at(-1)!
  const retained = (entry: WaitlistEntry) => !deletedIds.has(entry.id)
  const items = page?.items.filter(retained) ?? []
  const snapshot = unfilteredPage && {
    ...unfilteredPage,
    items: unfilteredPage.items.filter(retained),
  }
  const entries = search
    ? items.filter((entry) => matchesWaitlistEntry(entry, search))
    : items
  const signIn = issue === "session_expired"
  const joinedTotal =
    joined === undefined ? undefined : joined + admissions.count
  const total =
    status === "joined_group"
      ? joinedTotal
      : !status
        ? metrics?.total.value
        : undefined

  async function load(
    nextStatus: WaitlistStatus | undefined,
    nextPositions: Position[],
    preserveSelection = false,
    quiet = false
  ) {
    if (requestInProgress.current) return
    requestInProgress.current = true
    if (!quiet) {
      setBusy(true)
      setIssue(null)
    }
    try {
      const result = await sendWaitlistRequest(
        {
          action: "list",
          status: nextStatus,
          cursor: nextPositions.at(-1)?.cursor,
        },
        waitlistPage
      )
      setPage(result)
      if (!nextStatus && nextPositions.length === 1) setUnfilteredPage(result)
      setStatus(nextStatus)
      setPositions(nextPositions)
      if (!quiet) {
        setSearch("")
        setQuery("")
      }
      setSelected((entry) =>
        preserveSelection
          ? result.items.find((row) => row.id === entry?.id)
          : undefined
      )
    } catch (error) {
      const code = waitlistIssue(error)
      // A refresh the user did not ask for only speaks up when they must sign in or verify.
      if (quiet && !quietFailures.has(code)) return
      if (code === "reauthentication_required") requestReauthentication?.()
      setIssue(
        code === "invalid_request" && nextPositions.length > 1
          ? "page_expired"
          : code
      )
      if (
        code === "forbidden" ||
        code === "session_expired" ||
        code === "reauthentication_required"
      ) {
        setPage(null)
        setUnfilteredPage(null)
        setSelected(undefined)
      }
    } finally {
      requestInProgress.current = false
      if (!quiet) setBusy(false)
    }
  }

  // The API says the waitlist changed: refetch the page being viewed without disturbing it.
  useRealtimeChange(() => void load(status, positions, true, true))

  function select(entry: WaitlistEntry) {
    setSelected(entry)
    setDrawerOpen(true)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const term = query.trim()
    setSearch(term)
    const matches = items.filter((entry) => matchesWaitlistEntry(entry, term))
    const match = matches.length === 1 ? matches[0] : undefined
    setSelected(match)
    setDrawerOpen(match !== undefined)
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
    setPage((current) => updatePage(current, status))
    setUnfilteredPage((current) => updatePage(current))
    setAdmissions((current) => ({ ...current, count: current.count + 1 }))
    setAnnouncement("Entry marked as joined.")
    refreshDashboard()
    if (status) void load(status, positions, true)
  }

  function refreshStale(code: string) {
    setAdmissionOpen(false)
    setDeleting(undefined)
    if (code === "reauthentication_required") {
      setSelected(undefined)
      setPage(null)
      setUnfilteredPage(null)
      setIssue(code)
      requestReauthentication?.()
      return
    }
    setAnnouncement(waitlistMessage(code))
    void load(status, positions, true)
  }

  function applyDelete(entry: WaitlistEntry) {
    setDeletedIds((current) => new Set(current).add(entry.id))
    setDeleting(undefined)
    setDrawerOpen(false)
    setAnnouncement("Waitlist entry deleted.")
    refreshDashboard()
  }

  const end = position.offset + items.length
  const resultTotal = page?.next_cursor ? total : end
  const paginationButton =
    "focus-visible:wefit-focus! min-h-10 rounded-xl border-white/35 bg-[#082920] px-5 text-white desktop-lg:text-base"

  return (
    <Group className="min-w-0">
      <Group className="desktop-lg:gap-5 flex min-w-0 flex-col gap-4">
        <WaitlistMetrics
          metrics={metrics}
          snapshot={snapshot}
          asOf={initial.asOf}
          joinedTotal={joinedTotal}
        />

        <Form
          aria-label="Find a waitlist entry on this page"
          onSubmit={submitSearch}
          className="desktop-lg:max-w-[40.8rem] desktop-lg:pt-1.5 min-w-0 pt-1"
        >
          <FieldContent
            className={cn(
              pillFieldClassName,
              "mobile-xl:flex-col mobile-xl:rounded-[1.75rem] md:flex-row md:rounded-full"
            )}
          >
            <Group className="relative w-full min-w-0 md:w-auto md:flex-1">
              <Input
                aria-label="Search by name, WhatsApp number, wellness goal, or status on this page"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  if (!event.target.value) setSearch("")
                }}
                type="search"
                autoComplete="off"
                placeholder="Name, WhatsApp, wellness goal or status"
                className={cn(pillInputClassName, "pl-10")}
              />
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-wefit-text-secondary"
              />
            </Group>
            <PillFormSubmit
              isDisabled={busy || !page}
              className="w-full md:w-auto"
            >
              Find
            </PillFormSubmit>
          </FieldContent>
        </Form>

        <Group
          aria-label="Filter by waitlist status"
          className="desktop-lg:gap-x-5 flex flex-wrap gap-x-1 border-b border-[#bfd5c488] sm:gap-x-4"
        >
          {filters.map((filter) => (
            <Button
              key={filter.label}
              variant="ghost"
              aria-pressed={filter.status === status}
              onPress={() => void load(filter.status, [firstPage])}
              isDisabled={busy || signIn || issue === "forbidden"}
              className={cn(
                buttonColorTransition,
                "focus-visible:wefit-focus! desktop-lg:min-w-28 desktop-lg:text-lg relative h-11 min-w-0 flex-1 rounded-none px-1 text-[0.82rem] font-normal whitespace-normal hover:bg-white/5 sm:min-w-20 sm:flex-none sm:px-5 sm:text-sm",
                filter.status === status &&
                  "font-bold text-[#d7ff45] after:absolute after:inset-x-2 after:bottom-0 after:h-1 after:rounded-t-full after:bg-[#d7ff45] after:content-['']"
              )}
            >
              {filter.label}
            </Button>
          ))}
        </Group>

        {issue && (
          <Group className="flex flex-wrap items-center gap-3">
            <Text role="alert" className="text-sm text-[#ffb29d]">
              {issue === "page_expired"
                ? "This page link expired. Start again from page 1."
                : waitlistMessage(issue)}
            </Text>
            {signIn ? (
              <LinkButton href="/signin" variant="lime-outline">
                Sign in
              </LinkButton>
            ) : (
              issue !== "forbidden" && (
                <Button
                  variant="lime-outline"
                  onPress={() => void load(status, [firstPage])}
                >
                  {issue === "page_expired" ? "Go to page 1" : "Retry"}
                </Button>
              )
            )}
          </Group>
        )}

        <Group className="min-w-0">
          {page && (
            <WaitlistTable
              entries={entries}
              busy={busy}
              empty={
                search
                  ? "No matches on this page."
                  : "No waitlist entries to show."
              }
              selectedId={selected?.id}
              select={select}
            />
          )}
        </Group>

        {page && (
          <>
            <Separator className="desktop-lg:mt-3.5 mt-1 bg-[#bfd5c488]" />
            <Group
              aria-label="Waitlist pagination"
              className="flex min-w-0 flex-wrap items-center justify-between gap-3"
            >
              <Text className="desktop-lg:text-lg text-sm">
                {search
                  ? `${entries.length} ${entries.length === 1 ? "match" : "matches"} on this page`
                  : items.length
                    ? `Showing ${waitlistNumbers.format(position.offset + 1)}–${waitlistNumbers.format(end)}${resultTotal ? ` of ${waitlistNumbers.format(resultTotal)}` : ""} entries`
                    : status
                      ? "No matching entries"
                      : "No entries"}
              </Text>
              <Group className="desktop-lg:gap-5 flex flex-wrap items-center gap-2">
                <Button
                  variant="lime-outline"
                  className={cn(paginationButton, "desktop-lg:min-w-28")}
                  isDisabled={busy || positions.length < 2}
                  onPress={() => void load(status, positions.slice(0, -1))}
                >
                  Previous
                </Button>
                <Text className="desktop-lg:text-base text-sm">
                  Page {positions.length}
                </Text>
                <Button
                  variant="lime-outline"
                  className={cn(
                    paginationButton,
                    "desktop-lg:min-w-20 border-wefit-lime"
                  )}
                  isDisabled={busy || !page.next_cursor}
                  onPress={() => {
                    if (page.next_cursor)
                      void load(status, [
                        ...positions,
                        { cursor: page.next_cursor, offset: end },
                      ])
                  }}
                >
                  Next
                </Button>
              </Group>
            </Group>
          </>
        )}
        <Text role="status" className="sr-only">
          {search && entries.length === 1 && "One matching entry on this page."}
        </Text>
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
            canAdmit={(page?.can_admit ?? permissions?.admit) !== false}
            canDelete={canDelete}
            busy={busy}
            close={() => setDrawerOpen(false)}
            openAdmission={() => setAdmissionOpen(true)}
            openDelete={() => setDeleting(selected)}
          />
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
