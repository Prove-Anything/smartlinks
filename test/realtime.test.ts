import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import * as realtime from '../src/api/realtime'

// SmartLinks Realtime client: one shared stream per collection+app, messages mapped back to logical
// channel names, change events filtered (and never heard twice by an admin), publish via our API.

class FakeEventSource {
  static CLOSED = 2
  static last: FakeEventSource | null = null
  readyState = 1
  listeners: Record<string, ((e: any) => void)[]> = {}
  closed = false
  constructor(public url: string) { FakeEventSource.last = this }
  addEventListener(type: string, fn: (e: any) => void) { (this.listeners[type] ||= []).push(fn) }
  emit(channel: string, name: string, data: unknown) {
    const env = { channel, name, data: JSON.stringify(data), encoding: 'json', timestamp: 1 }
    for (const fn of this.listeners.message || []) fn({ data: JSON.stringify(env), lastEventId: 'e1' })
  }
  open() { for (const fn of this.listeners.open || []) fn({}) }
  /** An error the stream itself sends (with a body); the stream stays open. */
  fail(code: number) { for (const fn of this.listeners.error || []) fn({ data: JSON.stringify({ code, statusCode: 404, message: 'no' }) }) }
  /** The connection drops for good (no body). */
  drop() { this.readyState = 2; for (const fn of this.listeners.error || []) fn({}) }
  close() { this.closed = true; this.readyState = 2 }
}

const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms))
/** Wait for something to happen, however slow the machine is; the assert after it says what was missing. */
const until = async (done: () => boolean, ms = 15_000) => {
  for (const end = Date.now() + ms; !done() && Date.now() < end; ) await wait(10)
}

describe('realtime', () => {
  const realFetch = globalThis.fetch
  let connects: any[]
  let publishes: any[]
  let grant: (body: any) => { name: string; channel: string }[]

  beforeEach(() => {
    connects = []
    publishes = []
    grant = (body) => [
      ...(body.feeds || []).filter((f: string) => f !== 'admin').map((f: string) => ({ name: `feed:${f}`, channel: `sl:c1:${f}` })),
      ...(body.channels || []).map((n: string) => ({ name: n, channel: `sl:c1:app:raffle:${n}` })),
    ]
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).EventSource = FakeEventSource
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const body = init.body ? JSON.parse(init.body) : {}
      if (String(url).endsWith('/public/realtime/connect')) {
        connects.push(body)
        const channels = grant(body)
        return new Response(JSON.stringify({ transport: 'sse', url: 'https://stream.test/sse?x=1', expiresAt: Date.now() + 3600_000, channels }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      if (String(url).endsWith('/public/realtime/publish')) {
        publishes.push(body)
        return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } })
      }
      return new Response('{}', { status: 404 })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch; delete (globalThis as any).EventSource })

  test('channel: one connection for several listeners; messages arrive by logical name and event', async () => {
    const scope = { collectionId: 'c1', appId: 'raffle' }
    const got: any[] = []
    const off1 = realtime.channel('draw', scope).subscribe('status', (m) => got.push(['a', m.data]))
    const off2 = realtime.channel('draw', scope).subscribe('*', (m) => got.push(['b', m.event]))
    await wait()
    assert.equal(connects.length, 1)
    assert.deepEqual(connects[0].channels, ['draw'])
    FakeEventSource.last!.emit('sl:c1:app:raffle:draw', 'status', { n: 7 })
    FakeEventSource.last!.emit('sl:c1:app:raffle:draw', 'other', {})
    assert.deepEqual(got, [['a', { n: 7 }], ['b', 'status'], ['b', 'other']])
    const es = FakeEventSource.last!
    off1(); off2()
    assert.equal(es.closed, true) // last listener gone → stream closed
  })

  test('publish goes through the SmartLinks API, never straight to the provider', async () => {
    await realtime.channel('draw', { collectionId: 'c1', appId: 'raffle' }).publish('status', { n: 1 })
    assert.deepEqual(publishes, [{ collectionId: 'c1', appId: 'raffle', channel: 'draw', event: 'status', data: { n: 1 } }])
  })

  test('onChange: filters, and a non-admin hears public changes', async () => {
    const got: any[] = []
    const off = realtime.onChange({ collectionId: 'c1', where: { type: 'record', recordType: 'entry' } }, (c) => got.push(c.id))
    await wait()
    assert.deepEqual(connects[connects.length - 1].feeds.sort(), ['admin', 'public'])
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'record', recordType: 'entry', id: 'r1', at: 1 })
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'record', recordType: 'other', id: 'r2', at: 1 })
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'product', id: 'p1', at: 1 })
    assert.deepEqual(got, ['r1'])
    off()
  })

  test('onChange: following one thing by type and id also hears "many of that type changed" (no id)', async () => {
    const one: any[] = []
    const byIdOnly: any[] = []
    const off1 = realtime.onChange({ collectionId: 'c1', where: { type: 'product', id: 'bed' } }, (c) => one.push(c.id ?? 'many'))
    const off2 = realtime.onChange({ collectionId: 'c1', where: { id: 'bed' } }, (c) => byIdOnly.push(c.type))
    await wait()
    const emit = (c: object) => FakeEventSource.last!.emit('sl:c1:public', 'change', { ...c, at: 1 })
    emit({ type: 'product', id: 'bed' }) // its own product
    emit({ type: 'product', id: 'chair' }) // someone else's
    emit({ type: 'product' }) // an import: many products
    emit({ type: 'settings' }) // no id, another type
    emit({ type: 'record', appId: 'a' }) // no id, another type
    assert.deepEqual(one, ['bed', 'many'])
    // A filter with no type follows an id, whatever it is: a change with no id is not for it.
    assert.deepEqual(byIdOnly, ['product'])
    off1()
    off2()
  })

  test('onChange: a change with no id still has to match the other fields given', async () => {
    const got: any[] = []
    const off = realtime.onChange({ collectionId: 'c1', where: { type: 'record', appId: 'raffle', id: 'r1' } }, (c) => got.push(c.appId))
    await wait()
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'record', appId: 'raffle', at: 1 })
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'record', appId: 'other', at: 1 })
    assert.deepEqual(got, ['raffle'])
    off()
  })

  test("onStaffChange: the app's staff feed, asked for with the app, filtered like any change", async () => {
    const got: any[] = []
    const off = realtime.onStaffChange({ collectionId: 'c1', appId: 'accord', where: { type: 'workOrder' } }, (c) => got.push(c.id))
    await wait()
    assert.deepEqual(connects[0], { collectionId: 'c1', appId: 'accord', feeds: ['staff'], channels: [] })
    FakeEventSource.last!.emit('sl:c1:staff', 'change', { type: 'workOrder', id: 'w1', appId: 'accord', at: 1 })
    FakeEventSource.last!.emit('sl:c1:staff', 'change', { type: 'stock', id: 'd1', productId: 'juice', at: 2 })
    FakeEventSource.last!.emit('sl:c1:staff', 'other', { type: 'workOrder', id: 'w2' })
    assert.deepEqual(got, ['w1'])
    off()
  })

  test('onChange: an admin gets both feeds but hears each change once (from the admin feed)', async () => {
    grant = (body) => (body.feeds || []).map((f: string) => ({ name: `feed:${f}`, channel: `sl:c1:${f}` }))
    const got: any[] = []
    const off = realtime.onChange({ collectionId: 'c1', where: { type: 'product' } }, (c) => got.push(c.id))
    await wait()
    FakeEventSource.last!.emit('sl:c1:admin', 'change', { type: 'product', id: 'p1', at: 1 })
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'product', id: 'p1', at: 1 })
    assert.deepEqual(got, ['p1'])
    off()
  })
  test('a dropped stream resumes from the last message; if that place is refused, it starts from now instead', async (ctx) => {
    const got: any[] = []
    const off = realtime.onChange({ collectionId: 'c1', where: { type: 'product' } }, (c) => got.push(c.id))
    ctx.after(off)
    await wait()
    FakeEventSource.last!.open()
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'product', id: 'p1', at: 1 })
    const first = FakeEventSource.last
    first!.drop()
    await until(() => FakeEventSource.last !== first)
    assert.equal(connects.length, 2)
    assert.match(FakeEventSource.last!.url, /lastEvent=e1/)

    // The provider opens the stream, then says the place we asked for is too old.
    const second = FakeEventSource.last
    second!.open()
    second!.fail(90003)
    await until(() => FakeEventSource.last !== second)
    assert.equal(connects.length, 3)
    assert.doesNotMatch(FakeEventSource.last!.url, /lastEvent/)
    FakeEventSource.last!.open()
    FakeEventSource.last!.emit('sl:c1:public', 'change', { type: 'product', id: 'p2', at: 2 })
    assert.deepEqual(got, ['p1', 'p2'])
  })

  test('a stream that opens and fails at once waits longer each time', async (ctx) => {
    const off = realtime.onChange({ collectionId: 'c1', where: { type: 'product' } }, (c) => void c)
    ctx.after(off)
    await wait()
    for (const ms of [1000, 2000]) {
      const before = connects.length
      const stream = FakeEventSource.last
      stream!.open()
      stream!.fail(50000)
      await wait(ms - 200)
      assert.equal(connects.length, before, `no new connection before ${ms} ms`)
      await until(() => FakeEventSource.last !== stream)
      assert.equal(connects.length, before + 1)
    }
  })
})
