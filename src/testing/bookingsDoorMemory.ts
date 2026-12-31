// src/testing/bookingsDoorMemory.ts
//
// Door check-in for the in-memory bookings engine (bookingsMemory.ts): ctx.sl.bookings.door / arrivals /
// tickets, with the platform's rules. A place counts once, the same item sent again changes nothing, `letIn`
// is never refused, an undo that syncs late leaves alone whoever came after it (docs/bookings.md, "At the door").
//
// Not here: the codes on wallet passes, and named seats.

const OPEN = ['confirmed', 'completed']
const MAX_ITEMS = 200
const MAX_CODES = 200
const PAGE = 500 // the most a page
const PAGE_DEFAULT = 50 // a page when none is asked for, as on every list
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ'

interface Engine {
  mem: { slots: any[]; bookings: any[]; allocations: any[]; door?: Record<string, { codes: string[]; marks: any[] }> }
  copy: <T>(v: T) => T
  withAllocations: (b: any) => any
  slotView: (s: any) => any
  fail: (code: string, message: string, status?: number, details?: any) => never
  callerUserId?: string | null
}

const ms = (v: any) => (v instanceof Date ? v.getTime() : new Date(v).getTime())
const iso = (v: any) => new Date(ms(v)).toISOString()
const listOf = (v: any): string[] => (Array.isArray(v) ? v : String(v ?? '').split(',')).map((s: any) => String(s).trim()).filter(Boolean)

export function bookingsDoorMemory({ mem, copy, withAllocations, slotView, fail, callerUserId }: Engine) {
  let seq = 1
  const bad = (message: string): never => fail('BAD_REQUEST', message, 400)
  const kept = (id: string) => ((mem.door ||= {})[id] ||= { codes: [], marks: [] })
  const slotOf = (b: any) => mem.slots.find((s) => mem.allocations.some((a) => a.bookingId === b.id && a.slotId === s.id))
  const slotIdsOf = (b: any) => mem.allocations.filter((a) => a.bookingId === b.id && a.slotId).map((a) => a.slotId)
  const live = (b: any) => kept(b.id).marks.filter((m) => !m.undoneAt)
  const byId = (id: any) => mem.bookings.find((b) => b.id === id && !b.deletedAt)

  /** The dates of a course (`data.sessions`, on the booking or its slot), or [] for anything that happens once. */
  function sessionsOf(b: any): Array<{ startsAt: string; endsAt: string | null }> {
    const own = (d: any) => (d && Array.isArray(d.sessions) ? d.sessions : [])
    const list = own(b.data).length ? own(b.data) : own(slotOf(b)?.data)
    return list.length > 1 ? list.map((s: any) => ({ startsAt: iso(s.startsAt), endsAt: s.endsAt ? iso(s.endsAt) : null })) : []
  }
  const endOf = (b: any) => Math.max(ms(b.endsAt), ...sessionsOf(b).map((s) => ms(s.endsAt || s.startsAt)))

  function newCode(): string {
    let out = ''
    for (let i = 0; i < 10; i++) out += ALPHABET[Math.floor(Math.random() * ALPHABET.length)]
    return out
  }
  const ticketIdFor = (b: any, place: number) => (place <= MAX_CODES ? `${b.id}:${b.quantity > 1 ? place : 0}` : null)
  function ticketsOf(b: any) {
    const { codes } = kept(b.id)
    const wanted = b.quantity > 1 ? Math.min(b.quantity, MAX_CODES) + 1 : 1
    while (codes.length < wanted) codes.push(newCode())
    const labels: string[] = []
    for (const l of b.admin?.payment?.lines || []) for (let i = 0; i < l.quantity; i++) labels.push(l.label)
    return codes.slice(0, wanted).map((code, number) => {
      const label = number > 0 ? labels[number - 1] : b.quantity === 1 ? labels[0] : null
      return { id: `${b.id}:${number}`, number, code, ...(label ? { label } : {}) }
    })
  }

  function arrivedOf(b: any, marks: any[], session = '') {
    const counted = marks.filter((m) => m.counted)
    if (!counted.length && b.status === 'completed') return b.quantity
    return counted.filter((m) => m.mark === 'in' && m.session === session).length
  }
  const firstOf = (rows: any[]) => {
    const r = rows.filter((x) => x.counted && x.mark === 'in').sort((a, b) => ms(a.at) - ms(b.at))[0]
    return r ? { first: { at: r.at, ...(r.device ? { device: r.device } : {}), ...(r.by ? { by: r.by } : {}) } } : {}
  }
  const slotBrief = (b: any) => { const s = slotOf(b); return s ? { id: s.id, startsAt: s.startsAt, endsAt: s.endsAt, title: s.data?.title || s.data?.name || null } : null }
  const countOf = (item: any): number | null => {
    if (item.count == null) return null
    const n = Number(item.count)
    if (!Number.isInteger(n) || n < 1 || n > 1000) bad('count is a whole number from 1 to 1000')
    return n
  }
  const timeOf = (item: any) => { const t = item.at ? ms(item.at) : NaN; return Number.isNaN(t) || t > Date.now() + 300000 ? iso(Date.now()) : iso(t) }

  function resolve(item: any): { b: any; number: number } | null {
    if (item.code) {
      let s = String(item.code).trim()
      if (s.includes('/')) s = s.split(/[?#]/)[0].split('/').filter(Boolean).pop() || ''
      const code = s.replace(/[\s-]/g, '').toUpperCase()
      for (const b of mem.bookings) { const number = b.deletedAt ? -1 : ticketsOf(b).findIndex((t) => t.code === code); if (number >= 0) return { b, number } }
      return null
    }
    if (item.ticketId) {
      const at = String(item.ticketId).lastIndexOf(':')
      const b = byId(String(item.ticketId).slice(0, at))
      return b ? { b, number: Number(String(item.ticketId).slice(at + 1)) } : null
    }
    if (item.bookingId) { const b = byId(item.bookingId); return b ? { b, number: 0 } : null }
    return bad('Say who: code, ticketId or bookingId')
  }

  function mark(item: any, { b, number }: { b: any; number: number }, device: string | null) {
    const absent = item.type === 'absent'
    const letIn = !absent && item.letIn === true
    const sessions = sessionsOf(b)
    let session = ''
    let badSession = false
    if (sessions.length) {
      const hit = item.session ? sessions.find((s) => ms(s.startsAt) === ms(item.session)) : null
      if (hit) session = hit.startsAt
      else badSession = true
    }
    const all = kept(b.id).marks
    const here = live(b).filter((m) => m.session === session)
    const marked = new Map<number, any>(here.filter((m) => m.counted).map((m) => [m.place, m]))
    const answer = (result: string, places: number[], counted: number, extra: any = {}) => ({
      result, counted, bookingId: b.id,
      ...(places.length ? { ticketIds: places.map((p) => ticketIdFor(b, p)).filter(Boolean) } : {}),
      arrived: badSession ? 0 : arrivedOf(b, live(b).filter((m) => m.session === session), session), places: b.quantity, ...extra,
    })
    const about = (problem: string | null) => (problem === 'not_confirmed' ? { status: b.status } : problem === 'wrong_slot' ? { slot: slotBrief(b) } : {})

    const mine = all.filter((m) => m.itemId === item.id) // sent before: the same answer, nothing changed
    if (mine.length) {
      const problem = mine.find((m) => m.problem)?.problem || null
      const counted = mine.filter((m) => m.counted)
      return answer(problem || mine[0].mark, counted.map((m) => m.place), counted.length, problem === 'already_in' ? firstOf(here.filter((m) => m.itemId !== item.id)) : about(problem))
    }

    const at = timeOf(item)
    const save = (over: any) => {
      all.push({ id: `arrival-${seq++}`, itemId: item.id, mark: absent ? 'absent' : 'in', place: null, session, quantity: 1, counted: true, problem: null, at, device, by: callerUserId || null, ...over })
      b.updatedAt = iso(Date.now())
    }
    let flag: string | null = null
    if (!OPEN.includes(b.status) && !(absent && b.status === 'no_show')) flag = 'not_confirmed'
    else if (item.slotId && slotIdsOf(b).length && !slotIdsOf(b).includes(item.slotId)) flag = 'wrong_slot'

    const asked = countOf(item)
    if (badSession) {
      if (letIn) save({ session: '', counted: false, problem: 'session_needed', quantity: asked || 1 })
      return answer('session_needed', [], 0)
    }
    if (flag && !letIn) return answer(flag, [], 0, about(flag))

    const mineOnly = number > 0 && b.quantity > 1 ? Math.min(number, b.quantity) : null
    const free = (mineOnly ? [mineOnly] : Array.from({ length: b.quantity }, (_, i) => i + 1))
      .filter((p) => marked.get(p)?.mark !== 'in').sort((x, y) => (marked.has(x) ? 1 : 0) - (marked.has(y) ? 1 : 0) || x - y)
    const allIn = b.status === 'completed' && !all.some((m) => m.counted) // completed by hand, nobody checked in: everyone came
    if (absent) {
      if (allIn || !free.length) return answer('already_in', [], 0, firstOf(here))
      const todo = free.filter((p) => !marked.has(p)).slice(0, asked || 1000)
      for (const place of todo) save({ place })
      return answer('absent', todo, todo.length)
    }
    if (allIn || !free.length) {
      if (letIn) save({ place: mineOnly ?? (b.quantity === 1 ? 1 : null), counted: false, problem: 'already_in', quantity: mineOnly || b.quantity === 1 ? 1 : asked || 1 })
      return answer('already_in', [], 0, firstOf(mineOnly ? here.filter((m) => m.place === mineOnly) : here))
    }
    const unsaid = !mineOnly && asked === null && free.length > 1
    if (unsaid && !letIn) return answer('count_needed', [], 0)
    const wanted = mineOnly ? 1 : asked || 1
    if (wanted > free.length && !letIn) return answer('too_many', [], 0)
    const take = free.slice(0, wanted)
    for (const p of take) if (marked.has(p)) Object.assign(marked.get(p), { undoneAt: iso(Date.now()), undoItemId: item.id }) // in beats absent
    const problem = flag || (unsaid ? 'count_needed' : null)
    for (const place of take) save({ place, problem })
    const over = wanted - take.length
    if (over > 0) save({ counted: false, problem: 'too_many', quantity: over })
    const out = answer(problem || (over > 0 ? 'too_many' : 'in'), take, take.length, about(flag))
    if (b.status === 'confirmed' && endOf(b) <= Date.now()) b.status = 'completed' // already over: attended at once
    return out
  }

  function undo(item: any, { b, number }: { b: any; number: number }) {
    const all = kept(b.id).marks
    const now = live(b)
    const asked = item.session ? iso(item.session) : ''
    const known = now.some((m) => m.session === asked) || now.some((m) => m.session) ? asked : ''
    const reply = (result: string, rows: any[]) => {
      const session = rows.length ? rows[0].session : known
      return { result, counted: rows.length, bookingId: b.id, arrived: live(b).filter((m) => m.counted && m.mark === 'in' && m.session === session).length, places: b.quantity }
    }
    const before = all.filter((m) => m.undoItemId === item.id)
    if (before.length) return reply('undone', before.filter((m) => m.counted))
    const at = ms(timeOf(item))
    const rows = item.itemId
      ? now.filter((m) => m.itemId === item.itemId)
      : now.filter((m) => m.counted && m.session === known && ms(m.at) <= at && !(number > 0 && b.quantity > 1 && m.place !== number))
        .sort((x, y) => ms(y.at) - ms(x.at) || y.place - x.place).slice(0, countOf(item) || 1000)
    if (!rows.length) return reply('nothing_to_undo', [])
    for (const m of rows) Object.assign(m, { undoneAt: iso(Date.now()), undoItemId: item.id })
    const counted = rows.filter((m) => m.counted)
    // Another phone had let the same place in while this tap stood in its way: that one counts now.
    for (const m of counted.filter((x) => x.mark === 'in')) {
      const waits = live(b).filter((x) => !x.counted && ['already_in', 'too_many'].includes(x.problem) && x.session === m.session && (x.device || '') !== (m.device || ''))
      const next = waits.find((x) => x.place === m.place) || waits.find((x) => x.place == null)
      if (!next) continue
      if (next.quantity > 1) { next.quantity -= 1; all.push({ ...next, id: `arrival-${seq++}`, place: m.place, quantity: 1, counted: true, problem: null }) }
      else Object.assign(next, { place: m.place, counted: true, problem: null })
    }
    b.updatedAt = iso(Date.now())
    if (b.status === 'completed' && counted.length && !live(b).some((m) => m.counted && m.mark === 'in')) b.status = 'confirmed'
    return reply('undone', counted)
  }

  /** What a booking's move does to its arrivals: they were for the old time, unless the new one overlaps it. */
  function clearForMove(b: any, from: { startsAt: any; endsAt: any }) {
    if (ms(b.startsAt) < ms(from.endsAt) && ms(from.startsAt) < ms(b.endsAt)) return
    for (const m of live(b)) if (!m.session || ms(m.session) > Date.now()) m.undoneAt = iso(Date.now())
  }

  return {
    clearForMove,
    async tickets(bookingId: string) {
      const b = byId(bookingId)
      if (!b) fail('NOT_FOUND', 'Booking not found', 404)
      return { items: copy(ticketsOf(b)), nextCursor: null }
    },
    async arrivals(input: any = {}) {
      const items = input.items
      if (!Array.isArray(items) || !items.length) bad('items is a list of what happened')
      if (items.length > MAX_ITEMS) bad(`At most ${MAX_ITEMS} items at a time`)
      const device = input.device ? String(input.device).slice(0, 100) : null
      const out: any[] = []
      for (const raw of items) {
        const item = { ...raw, id: raw?.id == null ? '' : String(raw.id) }
        try {
          if (!item.id || item.id.length > 100) bad('Each item needs its own id (at most 100 characters)')
          if (!['in', 'absent', 'undo'].includes(item.type)) bad('type is in, absent or undo')
          const taken = item.type === 'undo' && item.itemId
          const who = taken ? { b: mem.bookings.find((b) => kept(b.id).marks.some((m) => m.itemId === item.itemId)), number: 0 } : resolve(item)
          if (!who || !who.b) out.push({ id: item.id, result: taken ? 'nothing_to_undo' : 'unknown', counted: 0 })
          else out.push({ id: item.id, ...(item.type === 'undo' ? undo(item, who) : mark(item, who, device)) })
        } catch (e: any) {
          if (e?.code !== 'BAD_REQUEST') throw e // in a test, a real fault should be seen, not kept for later
          out.push({ id: item.id, result: 'invalid', counted: 0, message: e.message })
        }
      }
      return copy({ items: out, now: iso(Date.now()) })
    },
    async door(q: any = {}) {
      const slotIds = listOf(q.slotIds)
      if (!slotIds.length && !(q.from && q.to)) bad('Give slotIds, or from and to')
      const during = (x: any) => ms(x.startsAt) < ms(q.to) && ms(x.endsAt) > ms(q.from)
      const resource = q.resourceType && q.resourceId
      const claims = (b: any) => mem.allocations.some((a) => a.bookingId === b.id && (!slotIds.length || slotIds.includes(a.slotId)) && (!resource || (a.resourceType === q.resourceType && a.resourceId === q.resourceId)))
      const onList = (b: any) => !b.deletedAt && !(b.status === 'cancelled' && b.cancelReason === 'hold_expired') && (slotIds.length > 0 || during(b)) && ((!slotIds.length && !resource) || claims(b))
      const offset = q.cursor ? Number(q.cursor) || 0 : 0
      const changed = (b: any) => !q.since || ms(b.updatedAt) >= ms(q.since)
      const all = mem.bookings.filter((b) => onList(b) && changed(b))
      const limit = Math.min(Math.max(Number(q.limit) || PAGE_DEFAULT, 1), PAGE)
      const fields = listOf(q.data)
      const slots = offset ? [] : mem.slots.filter((s) => !s.deletedAt && (slotIds.length ? slotIds.includes(s.id) : during(s) && (!resource || (s.resourceType === q.resourceType && s.resourceId === q.resourceId))))
      return copy({
        slots: slots.map(slotView),
        items: all.slice(offset, offset + limit).map((b) => {
          const { admin, owner, data, idempotencyKey, ...view } = withAllocations(b)
          const marks = live(b)
          return {
            ...view,
            data: Object.fromEntries(fields.filter((k) => k in data).map((k) => [k, data[k]])), dataFields: Object.keys(data),
            ...(admin?.payment ? { payment: admin.payment } : {}),
            tickets: b.status === 'cancelled' ? [] : ticketsOf(b),
            arrivals: marks.map((m) => ({
              id: m.id, itemId: m.itemId, mark: m.mark, counted: m.counted, at: m.at,
              ...(m.place != null ? { place: m.place, ticketId: ticketIdFor(b, m.place) } : {}), ...(m.session ? { session: m.session } : {}),
              ...(m.quantity > 1 ? { quantity: m.quantity } : {}), ...(m.problem ? { problem: m.problem } : {}),
              ...(m.device ? { device: m.device } : {}), ...(m.by ? { by: m.by } : {}),
            })),
            ...(sessionsOf(b).length ? { course: true } : { arrived: arrivedOf(b, marks) }),
          }
        }),
        gone: q.since && !offset ? mem.bookings.filter((b) => changed(b) && !onList(b)).map((b) => b.id) : [],
        nextCursor: all.length > offset + limit ? String(offset + limit) : null,
        since: iso(Date.now() - 60000),
      })
    },
  }
}
