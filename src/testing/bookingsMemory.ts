// src/testing/bookingsMemory.ts
//
// In-memory ctx.sl.bookings for the server-function test harness — the platform's booking rules,
// small enough to read: slot capacity, per-person limits, no overlapping exclusive time, idempotent
// creates, holds that expire, all-or-nothing writes. Each operation checks and writes without an
// `await` in between, so concurrent calls in one test behave like the database: of ten requests for
// the last seat, exactly one wins. Errors carry the platform's `code` / `status` / `details`.

import { bookingsDoorMemory } from './bookingsDoorMemory'

export interface BookingsMemory {
  slots: any[]
  bookings: any[]
  allocations: any[]
  /** Ticket codes and what happened at the door, by booking id. */
  door?: Record<string, { codes: string[]; marks: any[] }>
}

export function createBookingsMemory(): BookingsMemory {
  return { slots: [], bookings: [], allocations: [] }
}

const ACTIVE = new Set(['held', 'pending', 'confirmed', 'completed', 'no_show'])

function fail(code: string, message: string, status = 409, details?: any): never {
  throw Object.assign(new Error(message), { code, status, ...(details ? { details } : {}) })
}

const ms = (v: any) => (v instanceof Date ? v.getTime() : new Date(v).getTime())
const iso = (t: number) => new Date(t).toISOString()
const overlaps = (a: any, b: any) => ms(a.startsAt) < ms(b.endsAt) && ms(b.startsAt) < ms(a.endsAt)
const copy = <T>(v: T): T => JSON.parse(JSON.stringify(v))
const page = (all: any[], params: any = {}) => {
  const limit = Math.min(Number(params.limit) || 25, 100)
  const offset = Number(params.offset) || 0
  const data = all.slice(offset, offset + limit).map(copy)
  return { data, pagination: { total: all.length, limit, offset, hasMore: offset + data.length < all.length } }
}

export function bookingsMemoryImpl(mem: BookingsMemory, caller: { contactId?: string | null; userId?: string | null } = {}) {
  let seq = 1
  const id = (p: string) => `${p}-${seq++}-${Math.random().toString(36).slice(2, 8)}`
  const now = () => Date.now()
  const slotOf = (slotId: string) => mem.slots.find((s) => s.id === slotId && !s.deletedAt)
  const withAllocations = (b: any) => ({ ...b, allocations: mem.allocations.filter((a) => a.bookingId === b.id) })
  const remaining = (s: any) => Math.max(0, s.capacity - s.booked)
  const slotView = (s: any) => copy({ ...s, remaining: remaining(s) })

  // Turn a request into claims (same forms as the platform).
  function claimsOf(input: any) {
    const quantity = input.quantity == null ? 1 : Number(input.quantity)
    if (!Number.isInteger(quantity) || quantity < 1) fail('BAD_REQUEST', 'quantity must be a positive integer', 400)
    const raw = Array.isArray(input.allocations) && input.allocations.length ? input.allocations : [{
      slotId: input.slotId, quantity,
      resourceType: input.resourceType ?? input.resource?.type, resourceId: input.resourceId ?? input.resource?.id,
    }]
    return raw.map((c: any) => {
      if (c.slotId) return { kind: 'capacity', slotId: c.slotId, quantity: c.quantity == null ? quantity : Number(c.quantity) }
      const startsAt = c.startsAt ?? input.startsAt
      const endsAt = c.endsAt ?? input.endsAt
      if (!(c.resourceType ?? c.resource?.type) || !(c.resourceId ?? c.resource?.id)) fail('BAD_REQUEST', 'A booking needs a slotId or a resource and a time', 400)
      if (!startsAt || !endsAt || ms(endsAt) <= ms(startsAt)) fail('BAD_REQUEST', 'startsAt and endsAt are required, with endsAt after startsAt', 400)
      const before = (c.bufferBefore ?? input.bufferBefore ?? 0) * 60000
      const after = (c.bufferAfter ?? input.bufferAfter ?? 0) * 60000
      return {
        kind: 'exclusive', resourceType: String(c.resourceType ?? c.resource?.type), resourceId: String(c.resourceId ?? c.resource?.id),
        startsAt: iso(ms(startsAt)), endsAt: iso(ms(endsAt)), blockStartsAt: iso(ms(startsAt) - before), blockEndsAt: iso(ms(endsAt) + after),
      }
    })
  }

  // Check every claim, then write them all — all-or-nothing, with no await in between.
  function claimAll(bookingId: string | null, claims: any[], contactId: string | null, active: boolean, ignoreBookingId?: string) {
    const writes: Array<() => void> = []
    const out: any[] = []
    for (const c of claims) {
      if (c.kind === 'capacity') {
        const s = slotOf(c.slotId)
        if (!s) fail('NOT_FOUND', 'Slot not found', 404)
        if (active) {
          if (s.status !== 'open') fail('SLOT_CLOSED', 'This slot is not taking bookings', 409, { slotId: s.id })
          if (s.booked + c.quantity > s.capacity) fail('SLOT_FULL', 'Not enough places left on this slot', 409, { slotId: s.id, remaining: remaining(s) })
          if (s.perContactLimit) {
            if (c.quantity > s.perContactLimit) fail('PER_CONTACT_LIMIT', `At most ${s.perContactLimit} per person on this slot`, 409, { slotId: s.id, limit: s.perContactLimit })
            if (contactId) {
              const held = mem.allocations.filter((a) => a.slotId === s.id && a.active && a.mode === 'capacity' && a.bookingId !== ignoreBookingId &&
                mem.bookings.find((b) => b.id === a.bookingId && b.contactId === contactId)).reduce((n, a) => n + a.quantity, 0)
              if (held + c.quantity > s.perContactLimit) fail('PER_CONTACT_LIMIT', `At most ${s.perContactLimit} per person on this slot`, 409, { slotId: s.id, limit: s.perContactLimit, held })
            }
          }
          writes.push(() => { s.booked += c.quantity })
        }
        out.push({ bookingId, slotId: s.id, resourceType: 'slot', resourceId: s.id, startsAt: s.startsAt, endsAt: s.endsAt, quantity: c.quantity, mode: 'capacity', active, visible: [s.startsAt, s.endsAt] })
      } else {
        const a = { bookingId, slotId: null, resourceType: c.resourceType, resourceId: c.resourceId, startsAt: c.blockStartsAt, endsAt: c.blockEndsAt, quantity: 1, mode: 'exclusive', active, visible: [c.startsAt, c.endsAt] }
        if (active) {
          const clash = [...mem.allocations, ...out].find((x) => x.active && x.mode === 'exclusive' && x.bookingId !== ignoreBookingId &&
            x.resourceType === a.resourceType && x.resourceId === a.resourceId && overlaps(x, a))
          if (clash) fail('RESOURCE_TAKEN', 'That time is no longer free', 409, { resourceType: a.resourceType, resourceId: a.resourceId, startsAt: a.startsAt, endsAt: a.endsAt })
        }
        out.push(a)
      }
    }
    for (const w of writes) w()
    let minStart: string | null = null
    let maxEnd: string | null = null
    for (const a of out) {
      const [s, e] = a.visible
      delete a.visible
      if (!minStart || ms(s) < ms(minStart)) minStart = s
      if (!maxEnd || ms(e) > ms(maxEnd)) maxEnd = e
      mem.allocations.push({ id: id('alloc'), data: {}, sourceSystem: null, ...a })
    }
    return { startsAt: minStart, endsAt: maxEnd }
  }

  function release(b: any, remove = false) {
    for (const a of mem.allocations.filter((x) => x.bookingId === b.id)) {
      if (a.active && a.mode === 'capacity') { const s = mem.slots.find((x) => x.id === a.slotId); if (s) s.booked = Math.max(0, s.booked - a.quantity) }
      a.active = false
    }
    if (remove) mem.allocations = mem.allocations.filter((x) => x.bookingId !== b.id)
  }

  const find = (bookingId: string) => {
    const b = mem.bookings.find((x) => x.id === bookingId && !x.deletedAt)
    if (!b) fail('NOT_FOUND', 'Booking not found', 404)
    return b
  }
  const { clearForMove, ...atTheDoor } = bookingsDoorMemory({ mem, copy, withAllocations, slotView, fail, callerUserId: caller.userId })
  const holdLapsed = (b: any) => b.status === 'held' && b.holdExpiresAt && ms(b.holdExpiresAt) < now()

  return {
    async create(input: any = {}) {
      const status = input.status || 'confirmed'
      if (!['held', 'pending', 'confirmed', 'waitlisted'].includes(status)) fail('BAD_REQUEST', 'status must be held, pending, confirmed or waitlisted', 400)
      if (input.idempotencyKey) {
        const prior = mem.bookings.find((b) => b.idempotencyKey === String(input.idempotencyKey))
        if (prior) return { ...copy(withAllocations(prior)), replayed: true }
      }
      const claims = claimsOf(input)
      const bookingId = id('booking')
      const contactId = input.contactId || null
      const visible = claimAll(bookingId, claims, contactId, status !== 'waitlisted')
      const b = {
        id: bookingId, status, contactId, companyId: input.companyId || null, visibility: input.visibility || 'owner',
        startsAt: input.startsAt ? iso(ms(input.startsAt)) : visible.startsAt, endsAt: input.endsAt ? iso(ms(input.endsAt)) : visible.endsAt,
        timezone: input.timezone || null, quantity: input.quantity == null ? 1 : Number(input.quantity),
        holdExpiresAt: status === 'held' ? iso(now() + (input.holdMinutes ?? 15) * 60000) : null,
        flags: [], cancelReason: null, idempotencyKey: input.idempotencyKey ? String(input.idempotencyKey) : null,
        ref: input.ref || null, customId: input.customId || null, productId: input.productId || null,
        data: input.data || {}, owner: input.owner || {}, admin: input.admin || {},
        createdAt: iso(now()), updatedAt: iso(now()), cancelledAt: null,
      }
      mem.bookings.push(b)
      return { ...copy(withAllocations(b)), replayed: false }
    },
    async get(bookingId: string) {
      const b = mem.bookings.find((x) => x.id === bookingId && !x.deletedAt)
      return b ? copy(withAllocations(b)) : null
    },
    async query(params: any = {}) {
      let all = mem.bookings.filter((b) => !b.deletedAt)
      if (params.status) { const s = String(params.status).split(','); all = all.filter((b) => s.includes(b.status)) }
      if (params.contactId) all = all.filter((b) => b.contactId === params.contactId)
      if (params.companyId) all = all.filter((b) => b.companyId === params.companyId)
      if (params.slotId) all = all.filter((b) => mem.allocations.some((a) => a.bookingId === b.id && a.slotId === params.slotId))
      if (params.from) all = all.filter((b) => ms(b.endsAt) > ms(params.from))
      if (params.to) all = all.filter((b) => ms(b.startsAt) < ms(params.to))
      all.sort((a, b) => ms(a.startsAt) - ms(b.startsAt))
      return page(all.map(withAllocations), params)
    },
    async mine(params: any = {}) {
      if (!caller.contactId) return { data: [], pagination: { total: 0, limit: 0, offset: 0, hasMore: false } }
      return this.query({ ...params, contactId: caller.contactId })
    },
    async update(bookingId: string, fields: any = {}) {
      const b = find(bookingId)
      for (const k of ['data', 'owner', 'admin', 'visibility', 'ref', 'timezone', 'productId', 'contactId', 'companyId', 'customId', 'flags']) if (fields[k] !== undefined) b[k] = fields[k]
      b.updatedAt = iso(now())
      return copy(withAllocations(b))
    },
    async confirm(bookingId: string, opts: any = {}) {
      const b = find(bookingId)
      if (b.status === 'confirmed') return copy(withAllocations(b))
      if (!['held', 'pending', 'waitlisted'].includes(b.status)) fail('INVALID_STATE', `A ${b.status} booking can't be confirmed`, 409, { status: b.status })
      // Paid bookings: confirmed by the payment, or waived. In memory there is no Stripe: a request
      // becomes a hold with a pretend pay link, and `payWith(bookingId)` below stands in for the webhook.
      const pay = b.admin && b.admin.payment
      if (pay && pay.status === 'awaiting') {
        if (opts.payment === 'waive') { pay.status = 'waived' }
        else if (b.status === 'pending') {
          b.status = 'held'; b.holdExpiresAt = iso(now() + 48 * 3600000)
          pay.payBy = b.holdExpiresAt; pay.link = `https://pay.test/${b.id}`
          return copy(withAllocations(b))
        } else fail('PAYMENT_REQUIRED', 'This booking is confirmed when it is paid for')
      }
      if (holdLapsed(b)) fail('HOLD_EXPIRED', 'The hold on this booking has run out')
      if (b.status === 'waitlisted') {
        const old = mem.allocations.filter((a) => a.bookingId === b.id)
        const claims = old.map((a) => a.mode === 'capacity'
          ? { kind: 'capacity', slotId: a.slotId, quantity: a.quantity }
          : { kind: 'exclusive', resourceType: a.resourceType, resourceId: a.resourceId, startsAt: a.startsAt, endsAt: a.endsAt, blockStartsAt: a.startsAt, blockEndsAt: a.endsAt })
        mem.allocations = mem.allocations.filter((a) => a.bookingId !== b.id)
        try { claimAll(b.id, claims, b.contactId, true) } catch (e) { mem.allocations.push(...old); throw e }
      }
      b.status = 'confirmed'; b.holdExpiresAt = null; b.updatedAt = iso(now())
      return copy(withAllocations(b))
    },
    async cancel(bookingId: string, opts: any = {}) {
      const b = find(bookingId)
      if (b.status === 'cancelled') return copy(withAllocations(b))
      if (!['held', 'pending', 'confirmed', 'waitlisted'].includes(b.status)) fail('INVALID_STATE', `A ${b.status} booking can't be cancelled`, 409, { status: b.status })
      release(b)
      b.status = 'cancelled'; b.cancelReason = opts.reason || 'admin'; b.cancelledAt = b.updatedAt = iso(now()); b.holdExpiresAt = null
      // A paid booking is refunded: 'full' (default) | 'none' | an amount.
      const pay = b.admin && b.admin.payment
      if (pay && ['paid', 'partially_refunded'].includes(pay.status) && opts.refund !== 'none') {
        await this.refund(bookingId, { amount: opts.refund === 'full' || opts.refund == null ? undefined : Number(opts.refund), reason: 'cancelled' })
      }
      return copy(withAllocations(b))
    },
    async move(bookingId: string, input: any = {}) {
      const b = find(bookingId)
      if (!['held', 'pending', 'confirmed'].includes(b.status)) fail('INVALID_STATE', `A ${b.status} booking can't be moved`, 409, { status: b.status })
      if (holdLapsed(b)) fail('HOLD_EXPIRED', 'The hold on this booking has run out')
      const claims = claimsOf({ quantity: b.quantity, ...input })
      const was = { startsAt: b.startsAt, endsAt: b.endsAt }
      // Check against everything except this booking's own claims; only then release + claim.
      const own = mem.allocations.filter((a) => a.bookingId === b.id)
      const freedSeats = new Map<string, number>()
      for (const a of own) if (a.active && a.mode === 'capacity') freedSeats.set(a.slotId, (freedSeats.get(a.slotId) || 0) + a.quantity)
      for (const [slotId, n] of freedSeats) { const s = mem.slots.find((x) => x.id === slotId); if (s) s.booked -= n }
      try {
        const visible = claimAll(b.id + ':move', claims, b.contactId, true, b.id)
        mem.allocations = mem.allocations.filter((a) => a.bookingId !== b.id)
        for (const a of mem.allocations) if (a.bookingId === b.id + ':move') a.bookingId = b.id
        b.startsAt = input.startsAt ? iso(ms(input.startsAt)) : visible.startsAt
        b.endsAt = input.endsAt ? iso(ms(input.endsAt)) : visible.endsAt
        b.updatedAt = iso(now())
        clearForMove(b, was)
      } catch (e) {
        for (const [slotId, n] of freedSeats) { const s = mem.slots.find((x) => x.id === slotId); if (s) s.booked += n }
        throw e
      }
      return copy(withAllocations(b))
    },
    /**
     * Paid bookings, in memory: prices from the slot's `data.prices` (ticket `lines`) or `input.prices`
     * (pass the app's price list for appointments). No Stripe: `checkoutUrl` is pretend; call
     * `payWith(bookingId)` to act as the payment arriving.
     */
    async checkout(input: any = {}) {
      const { lines, priceId, email, successUrl, cancelUrl, prices: priceList, ...create } = input
      const slot = create.slotId ? mem.slots.find((x: any) => x.id === create.slotId) : null
      const prices: any[] = (slot ? (slot.data && slot.data.prices) : priceList) || []
      const wanted: any[] = Array.isArray(lines) && lines.length ? lines : priceId ? [{ priceId, quantity: 1 }] : prices.length === 1 ? [{ priceId: prices[0].id, quantity: create.quantity || 1 }] : []
      const priced = wanted.map((w) => {
        const p = prices.find((x) => x.id === w.priceId)
        if (!p) fail('PRICE_NOT_FOUND', `There is no price "${w.priceId}"`, 400)
        return { priceId: p.id, label: p.label, unitAmount: Number(p.amount), quantity: Number(w.quantity || 1) }
      })
      const total = priced.reduce((a, l) => a + l.unitAmount * l.quantity, 0)
      if (!total) {
        const booking = await this.create(create)
        return { booking, replayed: booking.replayed, checkoutUrl: null, expiresAt: null, total: 0, currency: null }
      }
      const status = create.status === 'pending' ? 'pending' : 'held'
      const quantity = slot ? priced.reduce((a, l) => a + l.quantity, 0) : 1
      const payment = { status: 'awaiting', total, currency: 'GBP', refunded: 0, lines: priced, email: email || null, refunds: [] as any[] }
      const booking = await this.create({ ...create, quantity, status, holdMinutes: 40, admin: { ...(create.admin || {}), payment } })
      const checkoutUrl = status === 'held' ? `https://checkout.test/${booking.id}` : null
      return { booking, replayed: booking.replayed, checkoutUrl, expiresAt: checkoutUrl ? iso(now() + 30 * 60000) : null, total, currency: 'GBP', ...(status === 'pending' ? { request: true } : {}) }
    },
    /** In memory only: the payment for a booking arrives (as Stripe's webhook would). */
    async payWith(bookingId: string) {
      const b = find(bookingId)
      const pay = b.admin && b.admin.payment
      if (!pay) fail('NOT_PAID', 'This booking has no payment')
      pay.status = 'paid'; pay.paidAt = iso(now())
      b.status = 'confirmed'; b.holdExpiresAt = null; b.updatedAt = iso(now())
      return copy(withAllocations(b))
    },
    async refund(bookingId: string, opts: any = {}) {
      const b = find(bookingId)
      const pay = b.admin && b.admin.payment
      if (!pay || !['paid', 'partially_refunded'].includes(pay.status)) fail('NOT_PAID', 'This booking has no payment to refund')
      const left = pay.total - (pay.refunded || 0)
      const amount = opts.amount == null ? left : Number(opts.amount)
      if (!Number.isInteger(amount) || amount < 1 || amount > left) fail('BAD_REQUEST', `amount must be from 1 to ${left}`, 400)
      pay.refunded = (pay.refunded || 0) + amount
      pay.refunds = [...(pay.refunds || []), { id: id('re'), amount, reason: opts.reason || 'refund' }]
      pay.status = pay.refunded >= pay.total ? 'refunded' : 'partially_refunded'
      return { booking: copy(withAllocations(b)), refunded: amount, pending: false }
    },
    async extendHold(bookingId: string, holdMinutes: number) {
      const b = find(bookingId)
      if (b.status !== 'held') fail('INVALID_STATE', 'Only a held booking has a hold to extend', 409, { status: b.status })
      if (holdLapsed(b)) fail('HOLD_EXPIRED', 'The hold on this booking has run out')
      b.holdExpiresAt = iso(Math.min(now() + (holdMinutes ?? 15) * 60000, ms(b.createdAt) + 24 * 3600000))
      return copy(withAllocations(b))
    },
    /** Counts who would be messaged (no sends in memory); inject `sl.bookings.message` to assert sends. */
    async message(input: any = {}) {
      const list = input.slotId
        ? (await this.query({ slotId: input.slotId, status: (input.statuses || ['held', 'pending', 'confirmed']).join(',') })).data
        : (await this.query({ from: input.from, to: input.to, status: (input.statuses || ['held', 'pending', 'confirmed']).join(',') })).data
      const seen = new Set<string>()
      const out = { matched: list.length, sent: 0, skipped: { noContact: 0, duplicate: 0, failed: 0 }, failures: [] as any[] }
      for (const b of list) {
        if (!b.contactId) { out.skipped.noContact++; continue }
        const key = input.slotId ? b.contactId : `${b.contactId}:${b.id}`
        if (seen.has(key)) { out.skipped.duplicate++; continue }
        seen.add(key); out.sent++
      }
      return out
    },
    async complete(bookingId: string) { return outcome(find(bookingId), 'completed') },
    async noShow(bookingId: string) { return outcome(find(bookingId), 'no_show') },
    async reopen(bookingId: string) { return outcome(find(bookingId), 'confirmed') },
    ...atTheDoor,
    async freebusy(q: any = {}) {
      const refs = (q.resources || []).map((r: any) => (typeof r === 'string' ? { type: r.slice(0, r.indexOf(':')), id: r.slice(r.indexOf(':') + 1) } : r))
      return {
        from: iso(ms(q.from)), to: iso(ms(q.to)),
        resources: refs.map((r: any) => {
          const busy = mem.allocations
            .filter((a) => a.active && a.mode === 'exclusive' && a.resourceType === r.type && a.resourceId === r.id && overlaps(a, { startsAt: q.from, endsAt: q.to }))
            .map((a) => ({ start: Math.max(ms(a.startsAt), ms(q.from)), end: Math.min(ms(a.endsAt), ms(q.to)) }))
            .sort((a, b) => a.start - b.start)
          const merged: any[] = []
          for (const x of busy) { const l = merged[merged.length - 1]; if (l && x.start <= l.end) l.end = Math.max(l.end, x.end); else merged.push({ ...x }) }
          return { resourceType: r.type, resourceId: r.id, busy: merged.map((x) => ({ start: iso(x.start), end: iso(x.end) })) }
        }),
      }
    },
    slots: {
      async create(input: any = {}) {
        if (!input.startsAt || !input.endsAt || ms(input.endsAt) <= ms(input.startsAt)) fail('BAD_REQUEST', 'startsAt and endsAt are required, with endsAt after startsAt', 400)
        const s = {
          id: id('slot'), startsAt: iso(ms(input.startsAt)), endsAt: iso(ms(input.endsAt)), capacity: Number(input.capacity), booked: 0,
          perContactLimit: input.perContactLimit ?? null, status: input.status || 'open', visibility: input.visibility || 'public',
          resourceType: input.resourceType ?? null, resourceId: input.resourceId ?? null, seriesId: input.seriesId ?? null,
          timezone: input.timezone ?? null, ref: input.ref ?? null, productId: input.productId ?? null,
          data: input.data || {}, owner: input.owner || {}, admin: input.admin || {}, createdAt: iso(now()), deletedAt: null,
        }
        if (input.blockResource) {
          if (!s.resourceType || !s.resourceId) fail('BAD_REQUEST', 'blockResource needs resourceType + resourceId', 400)
          claimAll(null, [{ kind: 'exclusive', resourceType: s.resourceType, resourceId: s.resourceId, startsAt: s.startsAt, endsAt: s.endsAt, blockStartsAt: s.startsAt, blockEndsAt: s.endsAt }], null, true)
          mem.allocations[mem.allocations.length - 1].slotId = s.id
        }
        mem.slots.push(s)
        return slotView(s)
      },
      async createMany(inputs: any[], opts: any = {}) {
        const out = []
        for (const i of inputs || []) out.push(await this.create({ seriesId: opts.seriesId, ...i }))
        return out
      },
      async get(slotId: string) { const s = slotOf(slotId); return s ? slotView(s) : null },
      async query(params: any = {}) {
        let all = mem.slots.filter((s) => !s.deletedAt)
        if (params.status) all = all.filter((s) => s.status === params.status)
        if (params.available === true || params.available === 'true') all = all.filter((s) => s.booked < s.capacity)
        if (params.from) all = all.filter((s) => ms(s.endsAt) > ms(params.from))
        if (params.to) all = all.filter((s) => ms(s.startsAt) < ms(params.to))
        all.sort((a, b) => ms(a.startsAt) - ms(b.startsAt))
        return page(all.map((s) => ({ ...s, remaining: remaining(s) })), params)
      },
      async update(slotId: string, fields: any = {}) {
        const s = slotOf(slotId)
        if (!s) fail('NOT_FOUND', 'Slot not found', 404)
        if (fields.capacity !== undefined && Number(fields.capacity) < s.booked) fail('SLOT_OVERBOOKED', `${s.booked} places are already booked`, 409, { booked: s.booked })
        if ((fields.startsAt || fields.endsAt) && s.booked > 0) fail('SLOT_HAS_BOOKINGS', 'Move or cancel the bookings before changing the slot time', 409, { booked: s.booked })
        for (const k of ['capacity', 'perContactLimit', 'status', 'visibility', 'timezone', 'ref', 'productId', 'data', 'owner', 'admin']) if (fields[k] !== undefined) s[k] = fields[k]
        if (fields.startsAt) s.startsAt = iso(ms(fields.startsAt))
        if (fields.endsAt) s.endsAt = iso(ms(fields.endsAt))
        return slotView(s)
      },
      async delete(slotId: string) {
        const s = slotOf(slotId)
        if (!s) fail('NOT_FOUND', 'Slot not found', 404)
        if (s.booked > 0) fail('SLOT_HAS_BOOKINGS', 'Cancel the bookings before deleting the slot', 409, { booked: s.booked })
        s.deletedAt = iso(now()); s.status = 'cancelled'
        mem.allocations = mem.allocations.filter((a) => !(a.slotId === s.id && a.bookingId === null))
        return { success: true }
      },
    },
    blocks: {
      async create(input: any = {}) {
        if (!input.resourceType || !input.resourceId) fail('BAD_REQUEST', 'resourceType and resourceId are required', 400)
        if (!input.startsAt || !input.endsAt || ms(input.endsAt) <= ms(input.startsAt)) fail('BAD_REQUEST', 'startsAt and endsAt are required, with endsAt after startsAt', 400)
        const s = iso(ms(input.startsAt)), e = iso(ms(input.endsAt))
        claimAll(null, [{ kind: 'exclusive', resourceType: String(input.resourceType), resourceId: String(input.resourceId), startsAt: s, endsAt: e, blockStartsAt: s, blockEndsAt: e }], null, true)
        const a = mem.allocations[mem.allocations.length - 1]
        a.data = input.data || {}
        return copy(a)
      },
      async query(params: any = {}) {
        let all = mem.allocations.filter((a) => a.bookingId === null && a.slotId === null)
        if (params.resourceType) all = all.filter((a) => a.resourceType === params.resourceType)
        if (params.resourceId) all = all.filter((a) => a.resourceId === params.resourceId)
        return page(all, params)
      },
      async delete(blockId: string) {
        const before = mem.allocations.length
        mem.allocations = mem.allocations.filter((a) => !(a.id === blockId && a.bookingId === null && a.slotId === null))
        if (mem.allocations.length === before) fail('NOT_FOUND', 'Block not found', 404)
        return { success: true }
      },
    },
  }

  // confirmed, completed and no_show each go to either of the others: a wrong tap is taken back.
  function outcome(b: any, to: 'confirmed' | 'completed' | 'no_show') {
    if (b.status === to) return copy(withAllocations(b))
    if (!['confirmed', 'completed', 'no_show'].includes(b.status)) fail('INVALID_STATE', to === 'confirmed' ? `A ${b.status} booking has no outcome to take back` : `Only a confirmed booking can be marked ${to}`, 409, { status: b.status })
    b.status = to; b.updatedAt = iso(now())
    return copy(withAllocations(b))
  }
}
