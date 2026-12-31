import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi } from '../src/http'
import { bookings } from '../src/api/bookings'
import { createFunctionTestContext, createFunctionTestMemory } from '../src/testing'
import type { BookingDoorOptions, BookingArrivalsInput } from '../src/types/bookings'

// Door check-in (prove: server/docs/design/door-check-in.md): each call goes to the route prove serves
// (api/admin/collectionAdmin/appBookings.js, api/public/collection/appBookings.js), and the in-memory version
// in the test harness keeps the platform's rules.

const p = { collectionId: 'c1', appId: 'events' }
const door = (q: BookingDoorOptions) => bookings.admin.door({ ...p, ...q })
const arrivals = (i: BookingArrivalsInput) => bookings.admin.arrivals({ ...p, ...i })
const ownTickets = (id: string, editToken?: string) => bookings.tickets(id, { ...p, editToken })
const staffTickets = (id: string) => bookings.admin.tickets(id, p)
const reopen = (id: string) => bookings.admin.reopen(id, p)

const BASE = 'https://api.test/api/v1'
const ADMIN = '/admin/collection/c1/app/events/bookings'
const PUBLIC = '/public/collection/c1/app/events/bookings'

describe('door check-in: the calls', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any; headers: any }[]
  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: BASE, apiKey: 'k' })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url), body: init.body ? JSON.parse(init.body) : undefined, headers: init.headers || {} })
      return new Response(JSON.stringify({ items: [], nextCursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })
  const call = () => { const c = calls[calls.length - 1]; return [c.method, c.url.replace(BASE, ''), c.body] }

  test('the door list: slots or a time, the fields asked for, then what changed', async () => {
    await door({ slotIds: ['s1', 's2'], data: ['notes', 'table'] })
    assert.deepEqual(call(), ['GET', `${ADMIN}/door?slotIds=s1%2Cs2&data=notes%2Ctable`, undefined])
    await door({ from: new Date('2027-01-05T00:00:00Z'), to: '2027-01-06T00:00:00Z', resourceType: 'record', resourceId: 'jo', since: '2027-01-05T09:00:00.000Z', cursor: 'abc', limit: 100 })
    assert.deepEqual(call(), ['GET', `${ADMIN}/door?from=2027-01-05T00%3A00%3A00.000Z&to=2027-01-06T00%3A00%3A00Z&resourceType=record&resourceId=jo&since=2027-01-05T09%3A00%3A00.000Z&cursor=abc&limit=100`, undefined])
  })

  test('the door list is never answered from the cache', async () => {
    await door({ slotIds: ['s1'] })
    await door({ slotIds: ['s1'] })
    assert.equal(calls.length, 2)
  })

  test('what happened at the door is sent as it is', async () => {
    const items = [{ id: 'a', type: 'in' as const, code: 'K7QPX2M9XA', slotId: 's1' }, { id: 'b', type: 'undo' as const, itemId: 'a' }]
    await arrivals({ device: 'Front door', items })
    assert.deepEqual(call(), ['POST', `${ADMIN}/arrivals`, { device: 'Front door', items }])
  })

  test('tickets: the booker by default, with a guest\'s token; staff on the admin route', async () => {
    await ownTickets('b1')
    assert.deepEqual(call(), ['GET', `${PUBLIC}/b1/tickets`, undefined])
    await ownTickets('b1', 'tok')
    assert.deepEqual(call(), ['GET', `${PUBLIC}/b1/tickets`, undefined])
    assert.equal(calls[calls.length - 1].headers['X-Edit-Token'], 'tok')
    await staffTickets('b1')
    assert.deepEqual(call(), ['GET', `${ADMIN}/b1/tickets`, undefined])
  })

  test('taking an outcome back', async () => {
    await reopen('b1')
    assert.deepEqual(call(), ['POST', `${ADMIN}/b1/reopen`, {}])
  })
})

const def = (cap: string) => ({ capabilities: [cap], trigger: { type: 'http' }, visibility: 'public', authority: 'collection' }) as any
const t = (h: number) => new Date(Date.now() + h * 3600000).toISOString()

describe('door check-in: in the test harness', () => {
  const setUp = async (quantity: number, from = 1) => {
    const ctx = createFunctionTestContext({ def: def('sl:bookings:write'), caller: { userId: 'staff-1' } })
    const slot = await ctx.sl.bookings.slots.create({ startsAt: t(from), endsAt: t(from + 2), capacity: 20 })
    const booking = await ctx.sl.bookings.create({ slotId: slot.id, quantity, data: { name: 'Sam', notes: 'nuts' } })
    const { items } = await ctx.sl.bookings.tickets(booking.id)
    let n = 0
    const send = async (item: any, device = 'Door 1') => (await ctx.sl.bookings.arrivals({ device, items: [{ id: `i${++n}`, ...item }] })).items[0]
    return { ctx, slot, booking, tickets: items, send }
  }

  test('reading needs only read; letting people in needs write', async () => {
    const memory = createFunctionTestMemory()
    const ctx = createFunctionTestContext({ def: def('sl:bookings:read'), memory })
    assert.deepEqual((await ctx.sl.bookings.door({ slotIds: ['x'] })).items, [])
    await assert.rejects(ctx.sl.bookings.arrivals({ items: [{ id: 'a', type: 'in', code: 'x' }] }), { code: 'CAPABILITY_DENIED' })
    await assert.rejects(ctx.sl.bookings.reopen('x'), { code: 'CAPABILITY_DENIED' })
  })

  test('friends arrive apart, a ticket works once, and the party never counts more than were booked', async () => {
    const { booking, tickets, send } = await setUp(4)
    assert.deepEqual(tickets.map((x) => x.number), [0, 1, 2, 3, 4])
    assert.deepEqual([(await send({ type: 'in', code: tickets[2].code })).result, (await send({ type: 'in', code: tickets[2].code }, 'Door 2')).result], ['in', 'already_in'])
    assert.equal((await send({ type: 'in', code: tickets[0].code })).result, 'count_needed')
    assert.equal((await send({ type: 'in', bookingId: booking.id, count: 4 })).result, 'too_many')
    const rest = await send({ type: 'in', bookingId: booking.id, count: 3 })
    assert.deepEqual([rest.result, rest.counted, rest.arrived, rest.places], ['in', 3, 4, 4])
  })

  test('sent again, nothing changes; two phones with no signal, and undoing the first makes the second count', async () => {
    const { ctx, tickets, booking } = await setUp(1)
    const { arrivals } = ctx.sl.bookings
    const first = { device: 'A', items: [{ id: 'a1', type: 'in' as const, code: tickets[0].code, letIn: true }] }
    assert.deepEqual((await arrivals(first)).items, (await arrivals(first)).items)
    const [clash] = (await arrivals({ device: 'B', items: [{ id: 'b1', type: 'in', code: tickets[0].code, letIn: true }] })).items
    assert.deepEqual([clash.result, clash.counted, clash.first!.device], ['already_in', 0, 'A'])
    assert.equal((await arrivals({ device: 'A', items: [{ id: 'a2', type: 'undo', itemId: 'a1' }] })).items[0].arrived, 1)
    assert.equal((await ctx.sl.bookings.get(booking.id))!.status, 'confirmed')
  })

  test('the list keeps the app\'s own data back unless it is asked for, and never says so in a booking read', async () => {
    const { ctx, slot, booking, send } = await setUp(2)
    await send({ type: 'in', bookingId: booking.id, count: 1 })
    const bare = await ctx.sl.bookings.door({ slotIds: [slot.id] })
    assert.deepEqual([bare.items[0].data, bare.items[0].dataFields, bare.items[0].arrived], [{}, ['name', 'notes'], 1])
    assert.equal(bare.items[0].arrivals[0].by, 'staff-1')
    assert.deepEqual((await ctx.sl.bookings.door({ slotIds: [slot.id], data: ['name'] })).items[0].data, { name: 'Sam' })
    assert.ok(!JSON.stringify(await ctx.sl.bookings.get(booking.id)).includes(bare.items[0].tickets[0].code))
  })

  test('over already: attended at once, booked again when nobody is left in', async () => {
    const { ctx, booking, send } = await setUp(1, -4)
    await send({ type: 'in', bookingId: booking.id })
    assert.equal((await ctx.sl.bookings.get(booking.id))!.status, 'completed')
    await send({ type: 'undo', bookingId: booking.id })
    assert.equal((await ctx.sl.bookings.get(booking.id))!.status, 'confirmed')
  })

  test('a wrong tap on a register is taken back; one outcome can be swapped for the other', async () => {
    const { ctx, booking } = await setUp(1)
    await ctx.sl.bookings.noShow(booking.id)
    assert.equal((await ctx.sl.bookings.complete(booking.id)).status, 'completed')
    assert.equal((await ctx.sl.bookings.reopen(booking.id)).status, 'confirmed')
    await ctx.sl.bookings.cancel(booking.id)
    await assert.rejects(ctx.sl.bookings.reopen(booking.id), { code: 'INVALID_STATE' })
  })
})
