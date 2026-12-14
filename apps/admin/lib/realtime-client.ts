import {
  realtimeSubscription,
  type RealtimeSubscription,
} from "./realtime-contract"

const debounceMs = 250
const backoffMs = [1_000, 2_000, 5_000, 15_000, 30_000, 60_000]

/** The session ended or the account may watch nothing, so there is nothing to retry. */
export class RealtimeStopped extends Error {}

type Socket = Pick<
  WebSocket,
  "send" | "close" | "onopen" | "onmessage" | "onclose" | "onerror"
>

type Parts = {
  fetchSubscription: () => Promise<RealtimeSubscription>
  createSocket: (url: string) => Socket
  random: () => number
}

export async function requestSubscription() {
  const response = await fetch("/api/realtime", {
    method: "POST",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(10_000),
  })
  if (response.status === 401 || response.status === 403)
    throw new RealtimeStopped()
  if (!response.ok) throw new Error("Realtime is unavailable")
  return realtimeSubscription.parse(await response.json())
}

function readMessage(data: unknown) {
  if (typeof data !== "string") return undefined
  try {
    const message: unknown = JSON.parse(data)
    return message && typeof message === "object"
      ? (message as { type?: unknown; changed?: unknown })
      : undefined
  } catch {
    return undefined
  }
}

/**
 * Calls `onChange` when the API says something this dashboard shows has changed. The socket only
 * carries that nudge: the caller refetches through the normal routes. Returns a function that stops
 * listening.
 */
export function listenForChanges(
  onChange: (names?: string[]) => void,
  {
    fetchSubscription = requestSubscription,
    createSocket = (url) => new WebSocket(url),
    random = Math.random,
  }: Partial<Parts> = {}
) {
  let stopped = false
  let attempt = 0
  let socket: Socket | undefined
  let pending: ReturnType<typeof setTimeout> | undefined
  const timers = new Set<ReturnType<typeof setTimeout>>()

  function later(ms: number, run: () => void) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      run()
    }, ms)
    timers.add(timer)
    return timer
  }

  // The names gathered for the next call. None means anything may have changed.
  let names: Set<string> | undefined = new Set()

  function changed(named?: unknown[]) {
    if (!named) names = undefined
    else for (const name of named) names?.add(String(name))
    if (pending) return
    pending = later(debounceMs, () => {
      pending = undefined
      const heard = names && [...names]
      names = new Set()
      onChange(heard)
    })
  }

  function retry() {
    const base = backoffMs[Math.min(attempt, backoffMs.length - 1)]!
    attempt++
    later(base * (0.5 + random() / 2), () => void connect())
  }

  async function connect() {
    let current: RealtimeSubscription
    try {
      current = await fetchSubscription()
    } catch (error) {
      if (error instanceof RealtimeStopped) stop()
      else if (!stopped) retry()
      return
    }
    if (stopped) return

    const ws = createSocket(current.url)
    socket = ws

    function end() {
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null
      ws.close()
      socket = undefined
      retry()
    }

    // The ticket is the only thing the browser ever sends. The API closes the socket when the
    // session or the role ends, and asking for a new ticket then says so.
    ws.onopen = () => ws.send(JSON.stringify({ ticket: current.ticket }))
    ws.onerror = end
    ws.onclose = end
    ws.onmessage = ({ data }) => {
      const message = readMessage(data)
      if (message?.type === "ready") {
        attempt = 0
        // Anything that changed before the socket was open is caught up once.
        changed()
      } else if (Array.isArray(message?.changed)) changed(message.changed)
    }
  }

  function stop() {
    stopped = true
    timers.forEach((timer) => clearTimeout(timer))
    timers.clear()
    const closing = socket
    socket = undefined
    if (closing) {
      closing.onopen =
        closing.onmessage =
        closing.onclose =
        closing.onerror =
          null
      closing.close()
    }
  }

  void connect()
  return stop
}
