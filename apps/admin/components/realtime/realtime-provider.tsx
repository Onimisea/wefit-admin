"use client"

import { useRouter } from "next/navigation"
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { listenForChanges } from "@/lib/realtime-client"

type Listener = (names?: string[]) => void
type Listeners = { add(listener: Listener): () => void; refresh: () => void }

const RealtimeContext = createContext<Listeners | null>(null)

type Connect = (onChange: Listener) => Promise<() => void>

// What each screen shows. A change outside these does not read its page again, and a screen
// that is not listed is always read again.
const shown: Record<string, readonly string[]> = {
  "/": ["overview"],
  "/waitlists": ["waitlist"],
  "/users": ["users"],
  "/admins": ["admins", "users"],
  // Its own email, status and role. A role change names "users" too.
  "/profile": ["users"],
}

/** Whether a change is one of these. A change without names could be anything. */
const concerns = (names: string[] | undefined, topics?: readonly string[]) =>
  !names || !topics || names.some((name) => topics.includes(name))

const connectToRealtime: Connect = (onChange) =>
  Promise.resolve(listenForChanges(onChange))

/**
 * Keeps one realtime connection for the page. When the API says something changed it refreshes the
 * server-rendered data, and tells any component that holds its own copy to refetch.
 */
export function RealtimeProvider(props: {
  enabled?: boolean
  children: ReactNode
}) {
  return <ConnectedRealtimeProvider {...props} connect={connectToRealtime} />
}

/** The provider with its connection supplied, so it can be driven without a network. */
export function ConnectedRealtimeProvider({
  enabled = false,
  connect,
  children,
}: {
  enabled?: boolean
  connect: Connect
  children: ReactNode
}) {
  const { refresh } = useRouter()
  const [listeners] = useState(() => new Set<Listener>())
  const registry = useMemo<Listeners>(
    () => ({
      add(listener) {
        listeners.add(listener)
        return () => void listeners.delete(listener)
      },
      refresh,
    }),
    [listeners, refresh]
  )

  useEffect(() => {
    if (!enabled) return
    function changed(names?: string[]) {
      // A reload counts as using the session, so a hidden page does not keep it alive.
      if (document.visibilityState === "hidden") return
      if (concerns(names, shown[window.location.pathname])) registry.refresh()
      listeners.forEach((listener) => listener(names))
    }
    let stop: (() => void) | undefined
    let cancelled = false
    void connect(changed).then((stopListening) => {
      if (cancelled) stopListening()
      else stop = stopListening
    })
    // A hidden page skips reloads, so catch up when it comes back.
    const returned = () => changed()
    document.addEventListener("visibilitychange", returned)
    return () => {
      cancelled = true
      stop?.()
      document.removeEventListener("visibilitychange", returned)
    }
  }, [connect, enabled, listeners, registry])

  return <RealtimeContext value={registry}>{children}</RealtimeContext>
}

/**
 * Runs `onChange` when the API reports a change to one of the `topics`, or one it cannot name.
 * Without `topics`, on every change. Does nothing outside a provider.
 */
export function useRealtimeChange(
  onChange: () => void,
  topics?: readonly string[]
) {
  const registry = useContext(RealtimeContext)
  const latest = useRef({ onChange, topics })
  useEffect(() => {
    latest.current = { onChange, topics }
  })
  useEffect(
    () =>
      registry?.add((names) => {
        if (concerns(names, latest.current.topics)) latest.current.onChange()
      }),
    [registry]
  )
}

export function useDashboardRefresh() {
  return useContext(RealtimeContext)?.refresh
}
