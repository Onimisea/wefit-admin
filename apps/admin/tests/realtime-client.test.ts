import assert from "node:assert/strict"
import { test, type TestContext } from "node:test"

import {
  listenForChanges,
  RealtimeStopped,
  requestSubscription,
} from "../lib/realtime-client"
import type { RealtimeSubscription } from "../lib/realtime-contract"

const subscription: RealtimeSubscription = {
  token: "v1.payload.signature",
  expires_at: 1_850_000_300,
  http_domain:
    "abcdefghijklmnopqrstuvwxyz.appsync-api.af-south-1.amazonaws.com",
  realtime_domain:
    "abcdefghijklmnopqrstuvwxyz.appsync-realtime-api.af-south-1.amazonaws.com",
  channels: ["/admin/waitlist", "/admin/members"],
}

class FakeSocket {
  sent: unknown[] = []
  closed = false
  onopen: (() => void) | null = null
  onmessage: ((event: { data: unknown }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null
  constructor(
    readonly url: string,
    readonly protocols: string[]
  ) {}
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.closed = true
  }
  receive(message: unknown) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

async function setup(
  t: TestContext,
  getSubscription: () => Promise<RealtimeSubscription> = async () =>
    subscription
) {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const sockets: FakeSocket[] = []
  let changes = 0
  let fetches = 0
  const stop = listenForChanges(
    () => {
      changes++
    },
    {
      fetchSubscription: async () => {
        fetches++
        return getSubscription()
      },
      createSocket: (url, protocols) => {
        const socket = new FakeSocket(url, protocols)
        sockets.push(socket)
        return socket as never
      },
      random: () => 1,
    }
  )
  t.after(stop)
  await settle()
  return {
    sockets,
    stop,
    changes: () => changes,
    fetches: () => fetches,
    tick: async (ms: number) => {
      t.mock.timers.tick(ms)
      await settle()
    },
  }
}

const settle = () => new Promise<void>((resolve) => setImmediate(resolve))

function acknowledge(socket: FakeSocket, connectionTimeoutMs = 300_000) {
  socket.onopen?.()
  socket.receive({ type: "connection_ack", connectionTimeoutMs })
}

test("it connects to the AppSync realtime endpoint with the signed token in the subprotocol", async (t) => {
  const { sockets } = await setup(t)

  const [socket] = sockets
  assert.equal(sockets.length, 1)
  assert.equal(
    socket!.url,
    `wss://${subscription.realtime_domain}/event/realtime`
  )
  assert.equal(socket!.protocols[0], "aws-appsync-event-ws")
  const header = socket!.protocols[1]!
  assert.match(header, /^header-[A-Za-z0-9_-]+$/)
  const decoded = JSON.parse(
    Buffer.from(header.slice("header-".length), "base64url").toString()
  )
  assert.deepEqual(decoded, {
    host: subscription.http_domain,
    Authorization: subscription.token,
  })
})

test("it subscribes to every channel once the connection is acknowledged", async (t) => {
  const { sockets, changes } = await setup(t)
  const [socket] = sockets

  socket!.onopen?.()
  assert.deepEqual(socket!.sent, [{ type: "connection_init" }])
  socket!.receive({ type: "connection_ack", connectionTimeoutMs: 300_000 })

  const subscribes = socket!.sent.slice(1) as {
    type: string
    id: string
    channel: string
    authorization: unknown
  }[]
  assert.deepEqual(
    subscribes.map(({ type, channel, authorization }) => ({
      type,
      channel,
      authorization,
    })),
    subscription.channels.map((channel) => ({
      type: "subscribe",
      channel,
      authorization: { Authorization: subscription.token },
    }))
  )
  assert.equal(new Set(subscribes.map((s) => s.id)).size, 2)
  assert.equal(changes(), 0)
})

test("the first subscription catches up once, and bursts of events become one change", async (t) => {
  const { sockets, changes, tick } = await setup(t)
  const [socket] = sockets
  acknowledge(socket!)

  socket!.receive({ type: "subscribe_success", id: "wefit-1" })
  socket!.receive({ type: "subscribe_success", id: "wefit-2" })
  await tick(249)
  assert.equal(changes(), 0)
  await tick(1)
  assert.equal(changes(), 1)

  for (let event = 0; event < 3; event++)
    socket!.receive({
      type: "data",
      id: "wefit-1",
      event: ['{"type":"changed"}'],
    })
  await tick(250)
  assert.equal(changes(), 2)
})

test("keep-alives hold the connection and silence ends it", async (t) => {
  const { sockets, fetches, tick } = await setup(t)
  const [socket] = sockets
  acknowledge(socket!, 5_000)

  await tick(4_000)
  socket!.receive({ type: "ka" })
  await tick(4_000)
  assert.equal(socket!.closed, false)
  await tick(1_000)
  assert.equal(socket!.closed, true)

  await tick(1_000)
  assert.equal(sockets.length, 2)
  assert.equal(fetches(), 2)
})

test("a lost connection is retried with growing delays that reset after an acknowledgement", async (t) => {
  const { sockets, tick } = await setup(t)

  sockets[0]!.onclose?.()
  await tick(999)
  assert.equal(sockets.length, 1)
  await tick(1)
  assert.equal(sockets.length, 2)

  sockets[1]!.onerror?.()
  await tick(1_999)
  assert.equal(sockets.length, 2)
  await tick(1)
  assert.equal(sockets.length, 3)

  acknowledge(sockets[2]!)
  sockets[2]!.onclose?.()
  await tick(1_000)
  assert.equal(sockets.length, 4)
})

test("the connection is renewed regularly so ended access cannot outlive it", async (t) => {
  const { sockets, tick } = await setup(t)
  acknowledge(sockets[0]!, 60 * 60_000)

  await tick(10 * 60_000 - 1)
  assert.equal(sockets[0]!.closed, false)
  await tick(1)
  assert.equal(sockets[0]!.closed, true)
  await tick(1_000)
  assert.equal(sockets.length, 2)
})

test("an ended session or missing access stops it for good, other failures retry", async (t) => {
  const refused = await setup(t, async () => {
    throw new RealtimeStopped()
  })
  await refused.tick(120_000)
  assert.equal(refused.sockets.length, 0)
  assert.equal(refused.fetches(), 1)
  t.mock.timers.reset()

  let failures = 0
  const flaky = await setup(t, async () => {
    if (failures++ < 2) throw new Error("unavailable")
    return subscription
  })
  assert.equal(flaky.sockets.length, 0)
  await flaky.tick(1_000)
  await flaky.tick(2_000)
  assert.equal(flaky.sockets.length, 1)
})

test("a refused subscription ends that connection and tries again", async (t) => {
  const { sockets, tick } = await setup(t)
  acknowledge(sockets[0]!)

  sockets[0]!.receive({
    type: "subscribe_error",
    id: "wefit-1",
    errors: [{ errorType: "UnauthorizedException" }],
  })
  assert.equal(sockets[0]!.closed, true)
  await tick(1_000)
  assert.equal(sockets.length, 2)
})

test("unreadable or unknown messages are ignored", async (t) => {
  const { sockets, changes, tick } = await setup(t)
  const [socket] = sockets
  acknowledge(socket!)

  socket!.onmessage?.({ data: "not json" })
  socket!.onmessage?.({ data: new ArrayBuffer(1) })
  socket!.onmessage?.({ data: "null" })
  socket!.onmessage?.({ data: "5" })
  socket!.onmessage?.({ data: "{}" })
  socket!.onmessage?.({ data: '{"type":5}' })
  socket!.receive({ type: "something_new" })
  await tick(1_000)
  assert.equal(changes(), 0)
  assert.equal(socket!.closed, false)
})

test("a connection that ends twice is only retried once", async (t) => {
  const { sockets, tick } = await setup(t)

  sockets[0]!.onerror?.()
  sockets[0]!.onclose?.()
  await tick(1_000)
  assert.equal(sockets.length, 2)
})

test("stopping closes the socket and silences everything", async (t) => {
  const { sockets, stop, changes, tick } = await setup(t)
  acknowledge(sockets[0]!)
  sockets[0]!.receive({ type: "data" })

  stop()
  assert.equal(sockets[0]!.closed, true)
  await tick(10 * 60_000)
  assert.equal(changes(), 0)
  assert.equal(sockets.length, 1)
  sockets[0]!.receive({ type: "data" })
  stop()
})

test("stopping while the subscription is still being fetched opens nothing", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  let release: (value: RealtimeSubscription) => void = () => {}
  const sockets: FakeSocket[] = []
  const stop = listenForChanges(() => {}, {
    fetchSubscription: () =>
      new Promise((resolve) => {
        release = resolve
      }),
    createSocket: (url, protocols) => {
      const socket = new FakeSocket(url, protocols)
      sockets.push(socket)
      return socket as never
    },
  })
  stop()
  release(subscription)
  await settle()
  assert.equal(sockets.length, 0)
})

test("the subscription is requested from the BFF and a bad answer is classified", async (t) => {
  const calls: unknown[][] = []
  const respond = (status: number, body: unknown) =>
    t.mock.method(globalThis, "fetch", async (...args: unknown[]) => {
      calls.push(args)
      return Response.json(body, { status })
    })

  respond(200, subscription)
  assert.deepEqual(await requestSubscription(), subscription)
  assert.equal(calls[0]![0], "/api/realtime")
  assert.equal((calls[0]![1] as RequestInit).method, "POST")
  mock_restore(t)

  for (const status of [401, 403]) {
    respond(status, { error: "x" })
    await assert.rejects(requestSubscription(), RealtimeStopped)
    mock_restore(t)
  }
  respond(503, { error: "unavailable" })
  await assert.rejects(requestSubscription(), /unavailable/)
  mock_restore(t)
  respond(200, { nope: true })
  await assert.rejects(requestSubscription())
})

function mock_restore(t: TestContext) {
  t.mock.restoreAll()
}

test("without injected parts it uses the browser's fetch and WebSocket", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const opened: FakeSocket[] = []
  t.mock.method(globalThis, "fetch", async () => Response.json(subscription))
  Object.defineProperty(globalThis, "WebSocket", {
    configurable: true,
    writable: true,
    value: class extends FakeSocket {
      constructor(url: string, protocols: string[]) {
        super(url, protocols)
        opened.push(this)
      }
    },
  })
  const stop = listenForChanges(() => {})
  t.after(stop)
  await settle()
  assert.equal(opened.length, 1)
  assert.equal(
    opened[0]!.url,
    `wss://${subscription.realtime_domain}/event/realtime`
  )
})

test("an acknowledgement without a timeout uses the five minute default", async (t) => {
  const { sockets, tick } = await setup(t)
  sockets[0]!.onopen?.()
  sockets[0]!.receive({ type: "connection_ack" })

  await tick(299_999)
  assert.equal(sockets[0]!.closed, false)
  await tick(1)
  assert.equal(sockets[0]!.closed, true)
})

test("a failed fetch that finishes after stopping is not retried", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  let fail: (error: Error) => void = () => {}
  let fetches = 0
  const stop = listenForChanges(() => {}, {
    fetchSubscription: () => {
      fetches++
      return new Promise((_, reject) => {
        fail = reject
      })
    },
  })
  stop()
  fail(new Error("unavailable"))
  await settle()
  t.mock.timers.tick(120_000)
  await settle()
  assert.equal(fetches, 1)
})

test("with the browser's own randomness a failed connection is retried", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] })
  const upstream = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ error: "unavailable" }, { status: 503 })
  )
  const stop = listenForChanges(() => {})
  t.after(stop)
  await settle()
  t.mock.timers.tick(1_000)
  await settle()
  assert.equal(upstream.mock.callCount(), 2)
})
