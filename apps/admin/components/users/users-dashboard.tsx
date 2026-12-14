"use client"

import { Button, LinkButton } from "@workspace/ui/components/button"
import {
  DataTable,
  type DataTableSelection,
} from "@workspace/ui/components/data-table"
import { SheetContent } from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { useEffect, useRef, useState } from "react"

import { Group, Text } from "@/components/overview/overview-aria"
import { glowingPanelBackground } from "@/components/overview/overview-classes"
import { OverviewMetrics } from "@/components/overview/overview-metrics"
import {
  useDashboardRefresh,
  useRealtimeChange,
} from "@/components/realtime/realtime-provider"
import type { Overview } from "@/lib/overview-contract"
import {
  userPageSize,
  userPageSizes,
  userRole,
  userRoles,
  userSearchMaxLength,
  userStatus,
  userStatuses,
  usersPage,
  type UserAccount,
  type UserListInput,
  type UsersPage,
} from "@/lib/users-contract"

import {
  UserActionDialog,
  userActionCopy,
  type PendingUserAction,
} from "./user-action-dialog"
import { UserEntry, type UserViewer } from "./user-entry"
import {
  recordAccountView,
  sendUserRequest,
  usersIssue,
  usersMessage,
} from "./users-client"
import {
  userRoleLabels,
  userStatusLabels,
  usersColumns,
  usersSortOrders,
} from "./users-table"

type Query = Omit<UserListInput, "page" | "limit" | "sort"> &
  Required<Pick<UserListInput, "page" | "limit" | "sort">>

const roles = [
  { value: "all", label: "All roles" },
  ...userRoles.map((value) => ({ value, label: userRoleLabels[value] })),
]
const waitlist = [
  { value: "all", label: "All users" },
  { value: "true", label: "Joined" },
  { value: "false", label: "Not joined" },
]
const statuses = [
  { value: "all", label: "All statuses" },
  ...userStatuses.map((value) => ({ value, label: userStatusLabels[value] })),
]
const sortOptions = Object.values(usersSortOrders)
const blocked = new Set(["session_expired", "not_allowed"])
const detailsId = "user-details"

export function UsersDashboard({
  initial,
  viewer,
  metrics,
  initialSearch,
}: {
  initial: { page: UsersPage | null; error: string | null }
  viewer: UserViewer
  metrics:
    Pick<Overview["users"], "daily_signups" | "total_signups"> | undefined
  initialSearch?: string
}) {
  const refreshDashboard = useDashboardRefresh()
  const [page, setPage] = useState(initial.page)
  const [issue, setIssue] = useState(initial.error)
  const [busy, setBusy] = useState(false)
  const [query, setQuery] = useState<Query>({
    search: initialSearch,
    page: initial.page?.pagination.page ?? 1,
    limit: initial.page?.pagination.limit ?? userPageSizes[0],
    sort: "-created",
  })
  const [failed, setFailed] = useState<{
    query: Query
    resetSelection: boolean
  }>()
  const [selection, setSelection] = useState<DataTableSelection>({})
  const [drawer, setDrawer] = useState<{
    account: UserAccount
    open: boolean
  }>()
  const [target, setTarget] = useState<PendingUserAction>()
  const [announcement, setAnnouncement] = useState("")
  const loading = useRef<AbortController>(undefined)
  const disabled = issue !== null && blocked.has(issue)
  const filtered = !!(
    query.search ||
    query.status ||
    query.role ||
    query.joined_waitlist !== undefined
  )

  useEffect(() => () => loading.current?.abort(), [])

  async function load(
    next: Query,
    { quiet = false, resetSelection = false, automatic = false } = {}
  ) {
    if (quiet && loading.current) return
    loading.current?.abort()
    const controller = new AbortController()
    loading.current = controller
    if (!quiet) setBusy(true)

    // Only what the person asked for is recorded as a view.
    const fetchPage = (page: number, own = quiet || automatic) =>
      sendUserRequest(
        { ...next, action: "list", page, background: own || undefined },
        usersPage,
        controller.signal
      )
    try {
      let result = await fetchPage(next.page)
      if (controller.signal.aborted) return
      const lastPage = Math.max(1, result.pagination.total_pages)
      if (next.page > lastPage) {
        result = await fetchPage(lastPage, true)
        if (controller.signal.aborted) return
      }
      setPage(result)
      setQuery({
        ...next,
        page: result.pagination.page,
        limit: result.pagination.limit,
      })
      setIssue(null)
      setFailed(undefined)
      if (resetSelection) setSelection({})
      setDrawer((current) => {
        if (!current?.open) return current
        const account = result.items.find(
          (row) => row.id === current.account.id
        )
        return account ? { account, open: true } : { ...current, open: false }
      })
    } catch (error) {
      if (controller.signal.aborted) return
      const code = usersIssue(error)
      if (blocked.has(code)) {
        setPage(null)
        setDrawer(undefined)
        setSelection({})
      } else if (quiet) return
      setIssue(code)
      setFailed({ query: next, resetSelection })
    } finally {
      if (!controller.signal.aborted) {
        loading.current = undefined
        if (!quiet) setBusy(false)
      }
    }
  }

  useRealtimeChange(() => void load(query, { quiet: true }), ["users"])

  function changeFilters(change: Partial<Query>) {
    void load({ ...query, ...change, page: 1 }, { resetSelection: true })
  }

  function closeDrawer() {
    setDrawer((current) => current && { ...current, open: false })
  }

  function completed({ account, action }: PendingUserAction) {
    setTarget(undefined)
    setAnnouncement(userActionCopy[action].done)
    if (action === "delete") {
      setPage(
        (current) =>
          current && {
            ...current,
            items: current.items.filter((row) => row.id !== account.id),
          }
      )
      closeDrawer()
      setSelection((current) => {
        const next = { ...current }
        delete next[account.id]
        return next
      })
    }
    void load(query, { automatic: true })
    refreshDashboard?.()
  }

  return (
    <Group className="desktop-lg:gap-5 flex min-w-0 flex-col gap-4">
      <OverviewMetrics
        group="members"
        metrics={[
          {
            label: "Daily signups (excluding staff)",
            metric: metrics?.daily_signups ?? null,
          },
          {
            label: "Total signups (excluding staff)",
            metric: metrics?.total_signups ?? null,
          },
        ]}
      />

      <DataTable
        label="Users"
        data={page?.items}
        columns={usersColumns}
        getRowId={(row) => row.id}
        getRowLabel={(row) => row.email || row.id}
        busy={busy}
        disabled={disabled}
        empty={filtered ? "No matching users." : "No users to show."}
        notice={
          issue && (
            <Group className="flex flex-wrap items-center gap-3">
              <Text role="alert" className="text-sm text-wefit-coral">
                {usersMessage(issue)}
              </Text>
              {issue === "session_expired" ? (
                <LinkButton href="/signin" variant="lime-outline">
                  Sign in
                </LinkButton>
              ) : (
                !disabled && (
                  <Button
                    variant="lime-outline"
                    onPress={() => void load(failed?.query ?? query, failed)}
                  >
                    Retry
                  </Button>
                )
              )}
            </Group>
          )
        }
        search={{
          label: "Search users",
          placeholder: "Search by email",
          value: query.search ?? "",
          maxLength: userSearchMaxLength,
          onSubmit: (search) => changeFilters({ search: search || undefined }),
        }}
        filters={[
          {
            label: "Filter by role",
            value: query.role ?? "all",
            options: roles,
            onChange: (role) =>
              changeFilters({ role: userRole.safeParse(role).data }),
          },
          {
            label: "Filter by waitlist",
            value: String(query.joined_waitlist ?? "all"),
            options: waitlist,
            onChange: (value) =>
              changeFilters({
                joined_waitlist: value === "all" ? undefined : value === "true",
              }),
          },
          {
            label: "Filter by status",
            value: query.status ?? "all",
            options: statuses,
            onChange: (status) =>
              changeFilters({ status: userStatus.safeParse(status).data }),
          },
        ]}
        sorting={{
          order: usersSortOrders[query.sort],
          options: sortOptions,
          onChange: ({ id, desc }) =>
            changeFilters({
              sort:
                id === "email"
                  ? desc
                    ? "-email"
                    : "email"
                  : desc
                    ? "-created"
                    : "created",
            }),
        }}
        pagination={{
          page: query.page,
          size: query.limit,
          sizes: userPageSizes,
          total: page?.pagination.total ?? 0,
          onChange: (page, size) =>
            void load({ ...query, page, limit: userPageSize.parse(size) }),
        }}
        selection={{ value: selection, onChange: setSelection }}
        rowAction={{
          column: "email",
          dialogId: detailsId,
          activeId: drawer?.open ? drawer.account.id : undefined,
          onOpen: (account) => {
            setDrawer({ account, open: true })
            recordAccountView(account.id)
          },
        }}
      />

      <Text role="status" className="sr-only">
        {announcement}
      </Text>

      {drawer && (
        <SheetContent
          dialogId={detailsId}
          animation={drawer.open ? "open" : "closing"}
          isOpen={drawer.open}
          onOpenChange={closeDrawer}
          onAnimationComplete={(phase) => {
            if (phase === "closing") setDrawer(undefined)
          }}
          overlayClassName="bg-transparent"
          panelClassName="w-full max-w-[30rem] border-l border-[#6be1af66]"
          className={cn(
            glowingPanelBackground,
            "overflow-hidden p-5 font-sans text-white sm:p-7"
          )}
        >
          <UserEntry
            account={drawer.account}
            viewer={viewer}
            close={closeDrawer}
            onAction={(action) =>
              setTarget({ account: drawer.account, action })
            }
          />
        </SheetContent>
      )}
      {target && (
        <UserActionDialog
          target={target}
          close={() => setTarget(undefined)}
          completed={completed}
          refreshStale={() => void load(query, { automatic: true })}
        />
      )}
    </Group>
  )
}
