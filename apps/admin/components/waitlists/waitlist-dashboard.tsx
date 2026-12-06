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
import { cn } from "@workspace/ui/lib/utils"
import { Search } from "lucide-react"
import { useRef, useState, type FormEvent } from "react"
import { Form } from "react-aria-components"

import { Group, Text } from "@/components/overview/overview-aria"
import type { Overview } from "@/lib/overview-contract"
import type { WaitlistPermissions } from "@/lib/server/waitlists"
import {
  matchesWaitlistContact,
  waitlistPage,
  type WaitlistEntry,
  type WaitlistPage,
  type WaitlistStatus,
} from "@/lib/waitlist-contract"

import { WaitlistActionDialog } from "./waitlist-action-dialog"
import {
  sendWaitlistRequest,
  waitlistIssue,
  waitlistMessage,
} from "./waitlist-client"
import { WaitlistEntryPanel, type EntryAction } from "./waitlist-entry"
import { WaitlistMetrics, waitlistNumbers } from "./waitlist-metrics"
import { WaitlistTable, waitlistStatusLabel } from "./waitlist-table"

const filters = [
  { status: undefined, label: "All" },
  { status: "confirmed", label: waitlistStatusLabel.confirmed },
  { status: "joined_group", label: waitlistStatusLabel.joined_group },
] as const

const firstPage = { offset: 0, cursor: undefined }
type Position = { offset: number; cursor?: string }

export function WaitlistDashboard({
  initial,
  metrics,
  permissions,
}: {
  initial: { page: WaitlistPage | null; error: string | null; asOf: number }
  metrics: Overview["waitlist"]
  permissions: WaitlistPermissions
}) {
  const [page, setPage] = useState(initial.page)
  const [unfilteredPage, setUnfilteredPage] = useState(initial.page)
  const [issue, setIssue] = useState(initial.error)
  const [status, setStatus] = useState<WaitlistStatus>()
  const [positions, setPositions] = useState<Position[]>([firstPage])
  const [selected, setSelected] = useState<WaitlistEntry>()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")
  const [busy, setBusy] = useState(false)
  const [action, setAction] = useState<EntryAction>()
  const [announcement, setAnnouncement] = useState("")
  const requestInProgress = useRef(false)
  const position = positions.at(-1)!
  const items = page?.items ?? []
  const entries = search
    ? items.filter((entry) => matchesWaitlistContact(entry, search))
    : items
  const signIn =
    issue === "session_expired" || issue === "reauthentication_required"
  const total =
    status === "joined_group"
      ? metrics?.joined_group?.value
      : !status
        ? metrics?.total.value
        : undefined

  async function load(
    nextStatus: WaitlistStatus | undefined,
    nextPositions: Position[],
    preserveSelection = false
  ) {
    if (requestInProgress.current) return
    requestInProgress.current = true
    setBusy(true)
    setIssue(null)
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
      setSearch("")
      setQuery("")
      setSelected((entry) =>
        preserveSelection
          ? result.items.find((row) => row.id === entry?.id)
          : undefined
      )
    } catch (error) {
      const code = waitlistIssue(error)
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
      setBusy(false)
    }
  }

  function select(entry: WaitlistEntry) {
    setSelected(entry)
    setDrawerOpen(true)
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const contact = query.trim()
    setSearch(contact)
    const match = contact
      ? items.find((entry) => matchesWaitlistContact(entry, contact))
      : undefined
    setSelected(match)
    setDrawerOpen(match !== undefined)
  }

  function applyUpdate(updated: WaitlistEntry | null) {
    setAction(undefined)
    setSelected(updated ?? undefined)
    function updatePage(current: WaitlistPage | null, filter?: WaitlistStatus) {
      return (
        current && {
          ...current,
          items: current.items.flatMap((row) => {
            if (row.id !== selected?.id) return [row]
            return updated && (!filter || updated.status === filter)
              ? [updated]
              : []
          }),
        }
      )
    }
    setPage((current) => updatePage(current, status))
    setUnfilteredPage((current) => updatePage(current))
    setAnnouncement(
      updated
        ? action === "admit"
          ? "Entry marked as joined."
          : "Entry details saved."
        : "Waitlist entry deleted."
    )
    if (!updated || status) void load(status, positions, true)
  }

  function refreshStale(code: string) {
    setAction(undefined)
    setAnnouncement(waitlistMessage(code))
    void load(status, positions, true)
  }

  const end = position.offset + items.length
  const resultTotal = page?.next_cursor ? total : end
  const paginationButton =
    "focus-visible:wefit-focus! min-h-10 rounded-xl border-white/35 bg-[#082920] px-5 text-white hover:bg-[#114632] desktop-lg:text-base"

  return (
    <Group className="min-w-0">
      <Group className="desktop-lg:gap-5 flex min-w-0 flex-col gap-4">
        <WaitlistMetrics
          metrics={metrics}
          snapshot={unfilteredPage}
          asOf={initial.asOf}
        />

        <Form
          aria-label="Find a waitlist entry on this page"
          onSubmit={submitSearch}
          className="desktop-lg:max-w-[40.8rem] desktop-lg:pt-1.5 min-w-0 pt-1 font-sans"
        >
          <FieldContent
            className={cn(
              pillFieldClassName,
              "mobile-xl:flex-col mobile-xl:rounded-[1.75rem] md:flex-row md:rounded-full"
            )}
          >
            <Group className="relative w-full min-w-0 md:w-auto md:flex-1">
              <Input
                aria-label="Exact email or WhatsApp number on this page"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value)
                  if (!event.target.value) setSearch("")
                }}
                type="search"
                autoComplete="off"
                maxLength={254}
                placeholder="Exact email or WhatsApp number"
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
              <LinkButton href="/signin" variant="outline">
                Sign in
              </LinkButton>
            ) : (
              issue !== "forbidden" && (
                <Button
                  variant="outline"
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
                  ? "No exact match on this page."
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
                  ? `${entries.length} exact ${entries.length === 1 ? "match" : "matches"} on this page`
                  : items.length
                    ? `Showing ${waitlistNumbers.format(position.offset + 1)}–${waitlistNumbers.format(end)}${resultTotal ? ` of ${waitlistNumbers.format(resultTotal)}` : ""} entries`
                    : status
                      ? "No matching entries"
                      : "No entries"}
              </Text>
              <Group className="desktop-lg:gap-5 flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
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
                  variant="outline"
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
          panelClassName="w-full max-w-[30rem] border-l border-[#6be1af66]"
          className="overflow-hidden bg-[radial-gradient(ellipse_at_100%_0%,#e87659_0%,#c06b5355_10%,transparent_27%),radial-gradient(ellipse_at_0%_0%,#629261aa,transparent_31%),linear-gradient(148deg,#0a3429,#062a23_60%,#0b3026)] p-5 [font-family:Arial,Helvetica,sans-serif] text-white sm:p-7"
        >
          <WaitlistEntryPanel
            entry={selected}
            permissions={{
              ...permissions,
              admit: page?.can_admit ?? permissions.admit,
            }}
            busy={busy}
            close={() => setDrawerOpen(false)}
            openAction={setAction}
          />
          {action && (
            <WaitlistActionDialog
              key={selected.id + action}
              action={action}
              entry={selected}
              close={() => setAction(undefined)}
              onUpdated={applyUpdate}
              onStale={refreshStale}
            />
          )}
        </SheetContent>
      )}
    </Group>
  )
}
