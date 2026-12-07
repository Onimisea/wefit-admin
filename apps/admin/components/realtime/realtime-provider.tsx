"use client"

import { useRouter } from "next/navigation"
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"

import { listenForChanges } from "@/lib/realtime-client"

type Listeners = { add(listener: () => void): () => void }

const RealtimeContext = createContext<Listeners | null>(null)

type Connect = (onChange: () => void) => Promise<() => void>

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
  const router = useRouter()
  const [listeners] = useState(() => new Set<() => void>())
  const [registry] = useState<Listeners>(() => ({
    add(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }))

  useEffect(() => {
    if (!enabled) return
    function changed() {
      router.refresh()
      listeners.forEach((listener) => listener())
    }
    let stop: (() => void) | undefined
    let cancelled = false
    void connect(changed).then((stopListening) => {
      if (cancelled) stopListening()
      else stop = stopListening
    })
    // A hidden tab's connection can be throttled, so catch up when it comes back.
    function visible() {
      if (document.visibilityState === "visible") changed()
    }
    document.addEventListener("visibilitychange", visible)
    return () => {
      cancelled = true
      stop?.()
      document.removeEventListener("visibilitychange", visible)
    }
  }, [connect, enabled, listeners, router])

  return <RealtimeContext value={registry}>{children}</RealtimeContext>
}

/** Runs `onChange` whenever the API reports a change. Does nothing outside a provider. */
export function useRealtimeChange(onChange: () => void) {
  const registry = useContext(RealtimeContext)
  const latest = useRef(onChange)
  useEffect(() => {
    latest.current = onChange
  })
  useEffect(() => registry?.add(() => latest.current()), [registry])
}
