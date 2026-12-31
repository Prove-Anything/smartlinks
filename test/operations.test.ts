import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createFunctionTestContext, CapabilityError } from '../src/testing'
import { initializeApi, configureSdkCache } from '../src/http'
import { operations } from '../src/api/operations'

// Work orders, stock, bills of materials and made-from in the function test context: the same two gates
// as production (the capability, and collection authority), your stand-ins are called, anything else
// returns a stub echo.

const def = (capabilities: string[], authority: 'collection' | 'caller' = 'collection') =>
  ({ trigger: { type: 'http' as const }, authority, capabilities })

test('with the capability and collection authority, a stand-in is called with the arguments', async () => {
  const seen: any[] = []
  const ctx = createFunctionTestContext({
    def: def(['sl:stock:write']),
    sl: { stock: { move: async (input: any) => { seen.push(input); return { movementId: 'm1', kind: 'move', productId: input.productId, quantity: input.quantity, unit: 'each', replayed: false } as any } } },
  })
  const out = await ctx.sl.stock.move({ from: 'a', to: 'b', productId: 'cap', quantity: 5 })
  assert.equal(out.movementId, 'm1')
  assert.deepEqual(seen, [{ from: 'a', to: 'b', productId: 'cap', quantity: 5 }])
})

test('a call with no stand-in returns a stub echo', async () => {
  const ctx = createFunctionTestContext({ def: def(['sl:workorders:read']) })
  const res: any = await ctx.sl.workOrders.get('19264')
  assert.deepEqual(res, { __stub: true, method: 'workOrders.get', args: ['19264'] })
})

test('read capability reads but does not write; no capability, nothing', async () => {
  const ctx = createFunctionTestContext({ def: def(['sl:stock:read']) })
  await assert.doesNotReject(() => ctx.sl.stock.totals({ productId: 'cap' }))
  await assert.rejects(() => ctx.sl.stock.receive({ containerId: 'c', productId: 'cap', quantity: 1 }), (e: any) => e instanceof CapabilityError && e.capability === 'sl:stock:write')
  await assert.rejects(() => ctx.sl.boms.current({ productId: 'p' }), (e: any) => e instanceof CapabilityError && e.capability === 'sl:boms:read')
})

test('a function running as the caller cannot reach any of it', async () => {
  const ctx = createFunctionTestContext({ def: def(['sl:stock:write', 'sl:workorders:write'], 'caller') })
  await assert.rejects(() => ctx.sl.stock.totals({ productId: 'cap' }), (e: any) => e.code === 'NEEDS_COLLECTION_AUTHORITY')
  await assert.rejects(() => ctx.sl.workOrders.create({ ref: 'x' }), (e: any) => e.code === 'NEEDS_COLLECTION_AUTHORITY')
})

test('an event or cron function always has collection authority', async () => {
  const ctx = createFunctionTestContext({ def: { trigger: { type: 'cron', schedule: '0 * * * *' } as any, capabilities: ['sl:stock:read'] } })
  await assert.doesNotReject(() => ctx.sl.stock.short({ horizonDays: 30 }))
})

test('operations.transaction: writes only, each needing its capability; steps reach the stand-ins', async () => {
  const calls: string[] = []
  const ctx = createFunctionTestContext({
    def: def(['sl:stock:write', 'sl:workorders:write']),
    sl: {
      stock: { move: async () => { calls.push('move'); return {} as any } },
      workOrders: { completeStage: async () => { calls.push('complete'); return {} as any } },
    },
  })
  const out = await ctx.sl.operations.transaction([{ op: 'stock.move', args: [{}] }, { op: 'workOrders.completeStage', args: ['id', 'picking'] }])
  assert.equal(out.results.length, 2)
  assert.deepEqual(calls, ['move', 'complete'])
  await assert.rejects(() => ctx.sl.operations.transaction([{ op: 'stock.totals', args: [{}] }]), (e: any) => e.code === 'INVALID_INPUT')
  await assert.rejects(() => ctx.sl.operations.transaction([{ op: 'stock.vanish', args: [] }]), (e: any) => e.code === 'UNKNOWN_OP')
  await assert.rejects(() => ctx.sl.operations.transaction([{ op: 'boms.set', args: [{}] }]), (e: any) => e instanceof CapabilityError && e.capability === 'sl:boms:write')
})

// ── Stock counts: movements, minimums, low, setMinimums ─────────────────────────────────────────────

test('stock counts in a function: the three reads need read, setMinimums needs write', async () => {
  const seen: any[] = []
  const reader = createFunctionTestContext({
    def: def(['sl:stock:read']),
    sl: { stock: { low: async (params: any) => { seen.push(params); return { items: [], minimums: 2, notify: true, asOf: '2026-12-30T10:00:00.000Z' } } } },
  })
  const low = await reader.sl.stock.low({ limit: 20 })
  assert.equal(low.minimums, 2)
  assert.deepEqual(seen, [{ limit: 20 }])
  assert.deepEqual(await reader.sl.stock.minimums(), { __stub: true, method: 'stock.minimums', args: [] })
  assert.deepEqual(await reader.sl.stock.movements({ productId: 'cap' }), { __stub: true, method: 'stock.movements', args: [{ productId: 'cap' }] })
  await assert.rejects(() => reader.sl.stock.setMinimums({ minimums: { cap: 5 } }), (e: any) => e instanceof CapabilityError && e.capability === 'sl:stock:write')

  const writer = createFunctionTestContext({ def: def(['sl:stock:write']) })
  assert.deepEqual(await writer.sl.stock.setMinimums({ minimums: { cap: 5, pump: null }, notify: false }), { __stub: true, method: 'stock.setMinimums', args: [{ minimums: { cap: 5, pump: null }, notify: false }] })

  const none = createFunctionTestContext({ def: def([]) })
  await assert.rejects(() => none.sl.stock.movements(), (e: any) => e instanceof CapabilityError && e.capability === 'sl:stock:read')
})

test('stock counts in a transaction: setMinimums is a write step, the reads are refused', async () => {
  const ctx = createFunctionTestContext({ def: def(['sl:stock:write']) })
  const out = await ctx.sl.operations.transaction([{ op: 'stock.setMinimums', args: [{ minimums: { cap: 5 } }] }])
  assert.equal(out.results.length, 1)
  for (const op of ['stock.movements', 'stock.minimums', 'stock.low']) {
    await assert.rejects(() => ctx.sl.operations.transaction([{ op, args: [] }]), (e: any) => e.code === 'INVALID_INPUT')
  }
})

test('the admin handle sends each stock count call by name, with the arguments as given', async () => {
  const realFetch = globalThis.fetch
  const calls: { method: string; url: string; body: any }[] = []
  let reply: any = {}
  initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
  configureSdkCache({ enabled: false })
  ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
    calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
    return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
  }
  const call = () => { const c = calls[calls.length - 1]; return [c.method, c.url.replace('https://api.test/api/v1', ''), c.body] }
  const base = '/admin/collection/c%201/operations/stock'
  try {
    const ops = operations.admin.admin({ collectionId: 'c 1' })

    reply = { items: [{ id: 'm1', at: '2026-12-30T09:00:00.000Z', kind: 'adjust', productId: 'cap', variantId: null, batchId: null, quantity: 3, unit: 'each', by: -3, from: { containerId: 'bin', state: 'available' }, to: null, reason: 'Counted 4097', note: null, byApp: 'core-containers', actor: { type: 'user', id: 'u1' } }], limit: 50 }
    const moved = await ops.stock.movements({ productId: 'cap', kinds: ['receive', 'adjust'], from: '2026-12-01', limit: 50 })
    assert.deepEqual(call(), ['POST', `${base}/movements`, { args: [{ productId: 'cap', kinds: ['receive', 'adjust'], from: '2026-12-01', limit: 50 }] }])
    assert.equal(moved.items[0].by, -3)
    assert.equal(moved.items[0].from?.containerId, 'bin')

    reply = { minimums: { cap: 5 }, notify: true, appId: 'core-containers' }
    const now = await ops.stock.minimums()
    assert.deepEqual(call(), ['POST', `${base}/minimums`, { args: [] }])
    assert.equal(now.minimums.cap, 5)

    reply = { items: [{ productId: 'cap', variantId: null, name: 'Brass cap', option: null, available: 2, minimum: 5, short: 3, soldOut: false, unit: 'each' }], minimums: 1, notify: true, asOf: '2026-12-30T10:00:00.000Z' }
    const low = await ops.stock.low({ limit: 20 })
    assert.deepEqual(call(), ['POST', `${base}/low`, { args: [{ limit: 20 }] }])
    assert.equal(low.items[0].short, 3)

    reply = { minimums: { cap: 8 }, notify: false, appId: 'core-containers' }
    const after = await ops.stock.setMinimums({ minimums: { cap: 8, pump: null }, notify: false })
    assert.deepEqual(call(), ['POST', `${base}/setMinimums`, { args: [{ minimums: { cap: 8, pump: null }, notify: false }] }])
    assert.deepEqual(after, reply)
  } finally {
    globalThis.fetch = realFetch
  }
})
