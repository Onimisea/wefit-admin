import {
  realtimeSubscription,
  type RealtimeSubscription,
} from "./realtime-contract"

const subprotocol = "aws-appsync-event-ws"
const debounceMs = 250
// Reconnecting re-checks the staff member's permissions, so lost access ends within this time.
const renewMs = 10 * 60_000
const backoffMs = [1_000, 2_000, 5_000, 15_000, 30_000, 60_000]
const defaultTimeoutMs = 300_000

/** The session ended or the account may watch nothing, so there is nothing to retry. */
export class RealtimeStopped extends Error {}

type Socket = Pick<
  WebSocket,
  "send" | "close" | "onopen" | "onmessage" | "onclose" | "onerror"
>

type Parts = {
  fetchSubscription: () => Promise<RealtimeSubscription>
  createSocket: (url: string, protocols: string[]) => Socket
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
    return message && typeof message === "object" && "type" in message
      ? (message as { type: unknown; connectionTimeoutMs?: unknown })
      : undefined
  } catch {
    return undefined
  }
}

const base64url = (text: string) =>
  btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "")

/**
 * Calls `onChange` when the API says something this dashboard shows has changed. The socket only
 * carries that nudge: the caller refetches through the normal routes. Returns a function that stops
 * listening.
 */
export function listenForChanges(
  onChange: () => void,
  {
    fetchSubscription = requestSubscription,
    createSocket = (url, protocols) => new WebSocket(url, protocols),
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

  function cancel(timer: ReturnType<typeof setTimeout>) {
    clearTimeout(timer)
    timers.delete(timer)
  }

  function changed() {
    if (pending) return
    pending = later(debounceMs, () => {
      pending = undefined
      onChange()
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

    const header = base64url(
      JSON.stringify({
        host: current.http_domain,
        Authorization: current.token,
      })
    )
    const ws = createSocket(`wss://${current.realtime_domain}/event/realtime`, [
      subprotocol,
      `header-${header}`,
    ])
    socket = ws
    let watchdog: ReturnType<typeof setTimeout> | undefined
    let timeoutMs = defaultTimeoutMs
    let subscribed = false
    const renewal = later(renewMs, end)

    function end() {
      cancel(renewal)
      if (watchdog) cancel(watchdog)
      ws.onopen = ws.onmessage = ws.onclose = ws.onerror = null
      ws.close()
      socket = undefined
      retry()
    }

    function watch() {
      if (watchdog) cancel(watchdog)
      watchdog = later(timeoutMs, end)
    }

    ws.onopen = () => ws.send(JSON.stringify({ type: "connection_init" }))
    ws.onerror = end
    ws.onclose = end
    ws.onmessage = ({ data }) => {
      const message = readMessage(data)
      switch (message?.type) {
        case "connection_ack":
          attempt = 0
          if (typeof message.connectionTimeoutMs === "number")
            timeoutMs = message.connectionTimeoutMs
          watch()
          current.channels.forEach((channel, index) =>
            ws.send(
              JSON.stringify({
                type: "subscribe",
                id: `wefit-${index + 1}`,
                channel,
                authorization: { Authorization: current.token },
              })
            )
          )
          break
        case "ka":
          watch()
          break
        case "subscribe_success":
          // Anything that changed before the subscription existed is caught up once.
          if (!subscribed) changed()
          subscribed = true
          break
        case "data":
          changed()
          break
        case "subscribe_error":
          end()
          break
      }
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
