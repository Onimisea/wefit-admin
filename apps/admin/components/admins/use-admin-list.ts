import type { DataTableSelection } from "@workspace/ui/components/data-table"
import { useEffect, useRef, useState } from "react"

import { useRealtimeChange } from "@/components/realtime/realtime-provider"

/** The API will not answer these again, so what is on screen is removed. */
const blocked = new Set(["session_expired", "not_allowed"])

type Paged<T> = {
  items: T[]
  pagination: { page: number; limit: number; total_pages: number }
}

/** Paging, filters, selection and the open row of one table, as on the Users page. */
export function useAdminList<
  T extends { id: string },
  P extends Paged<T>,
  Q extends { page: number; limit: number },
>({
  initialQuery,
  read,
  issueOf,
  topics,
  keepOpen = false,
}: {
  initialQuery: Q
  read: (query: Q, signal: AbortSignal) => Promise<P>
  issueOf: (error: unknown) => string
  /** Live changes that reload the list. None for one that only reloads when asked. */
  topics?: readonly string[]
  /** For records that never change: a panel stays open when a reload moves its row away. */
  keepOpen?: boolean
}) {
  const [page, setPage] = useState<P | null>(null)
  const [issue, setIssue] = useState<string | null>(null)
  const [busy, setBusy] = useState(true)
  const [query, setQuery] = useState(initialQuery)
  const [failed, setFailed] = useState<Q>()
  const [selection, setSelection] = useState<DataTableSelection>({})
  const [drawer, setDrawer] = useState<{ item: T; open: boolean }>()
  const loading = useRef<AbortController>(undefined)
  // Something changed while a read was under way, which may not hold it.
  const again = useRef(false)

  // `own` marks a read nobody asked for, which the record leaves out.
  async function load(next: Q, quiet = false, own = quiet) {
    if (quiet && loading.current) {
      again.current = true
      return
    }
    loading.current?.abort()
    const controller = new AbortController()
    loading.current = controller
    if (!quiet) setBusy(true)

    try {
      let result = await read(
        { ...next, ...(own && { background: true }) },
        controller.signal
      )
      if (controller.signal.aborted) return
      const lastPage = Math.max(1, result.pagination.total_pages)
      if (next.page > lastPage) {
        result = await read(
          { ...next, page: lastPage, background: true },
          controller.signal
        )
        if (controller.signal.aborted) return
      }
      setPage(result)
      setQuery({ ...next, page: result.pagination.page })
      setIssue(null)
      setDrawer((current) => {
        if (!current?.open) return current
        const item = result.items.find((row) => row.id === current.item.id)
        if (item) return { item, open: true }
        return quiet && keepOpen ? current : { ...current, open: false }
      })
    } catch (error) {
      if (controller.signal.aborted) return
      const code = issueOf(error)
      if (blocked.has(code)) {
        setPage(null)
        setDrawer(undefined)
        setSelection({})
      } else if (quiet) return
      setIssue(code)
      setFailed(next)
    } finally {
      if (!controller.signal.aborted) {
        loading.current = undefined
        if (!quiet) setBusy(false)
        if (again.current) {
          again.current = false
          void load(next, true)
        }
      }
    }
  }

  // Read once it is on screen. The reference keeps the effect free of dependencies.
  const first = useRef(() => void load(initialQuery))
  useEffect(() => {
    // Put off a tick, so a mount React undoes at once asks for nothing.
    const start = setTimeout(first.current)
    return () => {
      clearTimeout(start)
      loading.current?.abort()
    }
  }, [])

  useRealtimeChange(() => {
    if (topics) void load(query, true)
  }, topics)

  // Only ever called with a panel on screen.
  const close = () => setDrawer((current) => ({ ...current!, open: false }))

  return {
    page,
    issue,
    busy,
    query,
    selection,
    setSelection,
    drawer,
    disabled: issue !== null && blocked.has(issue),
    open: (item: T) => setDrawer({ item, open: true }),
    close,
    dismiss: () => setDrawer(undefined),
    reload: () => load(query, false, true),
    // Only offered after a failure, so there is always a failed query.
    retry: () => load(failed!),
    /** A changed search, filter or sort starts again from the first page. */
    change(change: Partial<Q>) {
      setSelection({})
      return load({ ...query, ...change, page: 1 })
    },
    paginate: (page: number, limit: Q["limit"]) =>
      load({ ...query, page, limit }),
  }
}
