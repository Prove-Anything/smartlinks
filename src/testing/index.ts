// src/testing/index.ts
//
// Local test harness for SmartLinks server functions — importable as
// `@proveanything/smartlinks/testing`. It builds a `ctx` that matches the runtime
// contract AND enforces the declared capability envelope, so a function fails locally
// the same way it would after deploy — no "deploy and pray".
//
// Fidelity (documented in docs/server-functions.md "Testing & preview"):
//  - Capabilities are enforced EXACTLY as declared in the manifest `def` — pass the def
//    itself so "tested" can't drift from "declared".
//  - `ctx.sl` delegates to an impl you inject: your live SDK for real reads/writes, or
//    omit it for pure unit tests (methods return a stub result instead of hitting the
//    network — control flow + capability enforcement still run).
//  - `ctx.secrets` are FIXTURES you provide; real sealed secrets are server-only and
//    never resolvable locally.
//  - `ctx.fetch` is gated by the `network` capability just like production.
//  - Without an injected impl, appRecords / counters / contacts / interactions / messages / bookings run against
//    an in-memory store with the platform's rules (claim: singletonPer + customId; contacts by
//    email/phone, fill-empty only; bookings: capacity, per-person limits, no overlapping time,
//    idempotent creates), so idempotency, "never two of the same number" and "never oversold" are
//    testable. Inspect it via `ctx.memory`.

import type { AppFunctionDef, ServerFunctionContext, ServerFunctionInputs, ServerFunctionMessage, ServerFunctionMessageResult } from '../types/appManifest'
import type { WorkOrdersApi, StockApi, BomsApi, MadeFromApi, OperationsApi } from '../types/operations'
import type { CompaniesApi } from '../types/companies'
import type {
  ServerFunctionAllContacts, ServerFunctionAssetShares, ServerFunctionCases, ServerFunctionCompanyReads, ServerFunctionComms, ServerFunctionConversations,
  ServerFunctionReplies, ServerFunctionTeam, ServerFunctionThreads, ServerFunctionUserGroups,
} from '../types/functionCalls'
import { bookingsMemoryImpl, createBookingsMemory, type BookingsMemory } from './bookingsMemory'

export class CapabilityError extends Error {
  capability: string
  code = 'CAPABILITY_DENIED'
  constructor(capability: string, message?: string) {
    super(message || `capability not granted: ${capability}`)
    this.name = 'CapabilityError'
    this.capability = capability
  }
}

interface ParsedCaps { sl: Set<string>; secrets: Set<string>; networkAll: boolean; networkHosts: Set<string> }

// The SAME grammar the server enforces (prove server/services/functions/validate.js).
function parseCapabilities(list: string[] = []): ParsedCaps {
  const sl = new Set<string>()
  const secrets = new Set<string>()
  const networkHosts = new Set<string>()
  let networkAll = false
  for (const raw of list || []) {
    const cap = String(raw || '').trim()
    if (!cap) continue
    if (cap === 'network') { networkAll = true; continue }
    if (cap.startsWith('network:')) { networkHosts.add(cap.slice(8).toLowerCase()); continue }
    if (cap.startsWith('secrets:')) { secrets.add(cap.slice(8)); continue }
    if (cap.startsWith('sl:')) { sl.add(cap.slice(3)); continue }
  }
  return { sl, secrets, networkAll, networkHosts }
}

function allowsSl(p: ParsedCaps, resource: string, op: 'read' | 'write' | 'erase'): boolean {
  if (p.sl.has(`${resource}:${op}`)) return true
  if (op === 'read' && p.sl.has(`${resource}:write`)) return true // write implies read
  return false
}

/** Your own versions of some of these calls. */
type StandIns<T> = { [M in keyof T]?: (...args: any[]) => any }

/** The surface `ctx.sl` exposes — mirrors the server facade. Provide the methods your test needs. */
export interface TestSlImpl {
  appRecords?: {
    create?(fields: any): any; claim?(fields: any): any; update?(id: string, fields: any): any; upsert?(fields: any): any
    delete?(id: string): any; get?(id: string): any; query?(params: any): any; listTypes?(): any
    adjust?(id: string, by: Record<string, number>, opts?: any): any; aggregate?(params?: any): any; all?(recordType: string): any
  }
  /** ctx.sl.userGroups: `members(keys)` defaults to the `people` option; any other call you don't give returns a stub echo. */
  userGroups?: StandIns<ServerFunctionUserGroups>
  /** ctx.sl.appOptions.get(source, opts) — defaults to the in-memory one (records by convention, `valueLists`). */
  appOptions?: { get?(source: string, opts?: any): any }
  /** ctx.sl.transaction(ops, { idempotencyKey }) — defaults to the in-memory one (all or none, replay by key). */
  transaction?(ops: any[], opts?: any): any
  counters?: { next?(name: string, opts?: any): any; get?(name: string): any }
  /** Tag lookup. Default: any `<claimSetId>-<code>` resolves (pass `knownTags` to restrict). */
  tags?: { resolve?(id: string): any }
  contacts?: { upsert?(details: any): any; forCaller?(): any } & StandIns<ServerFunctionAllContacts>
  /**
   * People and conversations (docs/server-functions.md). No in-memory engine: give the calls your function
   * makes, and any other returns a stub echo (`team.notify` answers that it was sent). Permissions and
   * collection authority are enforced. What `threads` shows a function running as its caller is the
   * platform's to decide, so a stand-in returns whatever you give it.
   */
  comms?: StandIns<ServerFunctionComms>
  /** `ctx.sl.assets.shares` only; the other `ctx.sl.assets` calls have no stand-in. */
  assets?: { shares?: StandIns<ServerFunctionAssetShares> }
  team?: StandIns<ServerFunctionTeam>
  cases?: StandIns<ServerFunctionCases>
  threads?: StandIns<ServerFunctionThreads>
  conversations?: StandIns<ServerFunctionConversations>
  replies?: StandIns<ServerFunctionReplies>
  files?: Record<string, (...args: any[]) => any>
  interactions?: { record?(event: any): any }
  /**
   * ctx.sl.messages.send(input), called once the platform's own checks have passed. Default: every message
   * is "sent" and kept in `ctx.memory.messages`. Give one to test a refusal: `() => ({ ok: false, reason: 'opted_out' })`.
   */
  messages?: { send?(input: ServerFunctionMessage): any }
  products?: {
    get?(id: string, opts?: any): any; query?(body?: any, opts?: any): any
    create?(data: any, opts?: any): any; update?(id: string, data: any, opts?: any): any
  }
  attestations?: { create?(fields: any): any }
  /**
   * THIS app's own data. Provide impls to assert calls, or omit to use a built-in in-memory store
   * (so a counter test actually persists across calls within the test). `.global`/`.collection` and
   * per-call `{ scope }` share the same store in the harness.
   */
  appData?: {
    get?(opts?: any): any; set?(data: any, opts?: any): any
    getData?(opts?: any): any; setData?(data: any, opts?: any): any; delete?(opts?: any): any
  }
  /** Cross-app reads: return another app's data as the caller would see it. Keyed by appId. */
  app?: (appId: string) => { data?: { get?(opts?: any): any; getData?(opts?: any): any } }
  /**
   * Bookings. Omit to use the built-in in-memory engine (capacity, per-person limits, no overlapping
   * time, idempotent creates, holds) — inspect it via `ctx.memory.bookings`.
   */
  bookings?: Record<string, any>
  /**
   * Work orders, stock, bills of materials and made-from (docs/operations.md). There is no in-memory
   * engine for these: give the methods your function calls, and any other call returns a stub echo.
   * The harness still enforces both production gates: the capability, and collection authority.
   */
  workOrders?: Partial<WorkOrdersApi>
  stock?: Partial<StockApi>
  boms?: Partial<BomsApi>
  madeFrom?: Partial<MadeFromApi>
  operations?: Partial<OperationsApi>
  /**
   * Companies and the people at them (docs/companies.md). No in-memory engine: give the methods your
   * function calls, and any other call returns a stub echo. Both production gates are enforced: the
   * capability (`sl:companies:read` / `:write`) and collection authority.
   */
  companies?: Partial<Omit<CompaniesApi, 'contacts'>> & { contacts?: Partial<CompaniesApi['contacts']> } & StandIns<ServerFunctionCompanyReads>
}

export interface TestCaller {
  userId?: string | null
  /** The caller's contact id, for `ctx.sl.bookings.mine()`. Default: `contact-of-<userId>` when signed in. */
  contactId?: string | null
  anonymous?: boolean
  origin?: string | null
  ip?: string | null
  /** Keys of the user groups the caller is in, for `ctx.caller.userGroups`. Default: none. */
  userGroups?: string[]
}

export interface CreateFunctionTestContextOptions {
  /** The manifest declaration under test — its `capabilities` are the enforced envelope. */
  def: Pick<AppFunctionDef, 'capabilities' | 'trigger' | 'visibility' | 'authority'>
  collectionId?: string
  appId?: string
  caller?: TestCaller
  /** Fixture secrets, keyed by ref. Real sealed secrets are server-only and never available locally. */
  secrets?: Record<string, string>
  /** Backing impl for ctx.sl. Omit for pure unit tests (methods return a stub echo). */
  sl?: TestSlImpl
  /** Backing fetch (defaults to global fetch). Still gated by the `network` capability. */
  fetch?: typeof fetch
  /** What the platform would have prefetched as `ctx.inputs` (e.g. `{ entity: product }`). Default `{}`. */
  inputs?: ServerFunctionInputs
  /** Tags that exist, as `<claimSetId>-<code>` ids — `ctx.sl.tags.resolve` returns null for any other. */
  knownTags?: string[]
  /** Interaction type ids that exist for this app — `interactions.record` refuses others. Default: any. */
  knownInteractionTypes?: string[]
  /** Share one in-memory store between several contexts (e.g. concurrent callers in one test). */
  memory?: FunctionTestMemory
  /** People `ctx.sl.userGroups.members` answers from: who is in which user group (by key). */
  people?: Array<{ userId: string; name?: string | null; email?: string | null; userGroups: string[] }>
  /** Value lists `ctx.sl.appOptions.get('list:<id>')` answers from, by list id (as the admin saved them). */
  valueLists?: Record<string, Array<{ code: string; label?: string; active?: boolean }>>
}

/** The harness's in-memory platform state (when no impl is injected). */
export interface FunctionTestMemory {
  records: any[]
  counters: Record<string, number>
  contacts: Array<{ contactId: string; email?: string; phone?: string; [k: string]: any }>
  interactions: any[]
  /** What ctx.sl.messages.send sent, oldest first: the input, who it went to, and how. */
  messages: Array<ServerFunctionMessage & { messageId: string; contactId: string; channel: string }>
  /** Slots, bookings and allocations of the in-memory bookings engine. */
  bookings: BookingsMemory
  /** ctx.sl.transaction results by idempotency key (a repeat replays them). */
  transactions: Record<string, any[]>
  /** ctx.sl.history events (log ops and history.log), oldest first. */
  history: Array<{ id: string; at: string; type: string; entityId: string | null; data: Record<string, any>; actorType: null; actorId: null }>
}

/** A fresh in-memory store — pass the same one to several test contexts to simulate concurrent callers. */
export function createFunctionTestMemory(): FunctionTestMemory {
  return { records: [], counters: {}, contacts: [], interactions: [], messages: [], bookings: createBookingsMemory(), transactions: {}, history: [] }
}

export interface FunctionTestContext extends ServerFunctionContext {
  /** Captured log lines (also written via ctx.log). */
  logs: Array<{ at: string; message: string; data?: Record<string, any> }>
  /** The in-memory platform state this context reads and writes. */
  memory: FunctionTestMemory
}

const stub = (method: string, args: any[]) => ({ __stub: true, method, args })

/**
 * Build a capability-enforcing test ctx for a server function. Run your handler with it:
 *
 *   const ctx = createFunctionTestContext({ def, caller: { userId: 'me' }, secrets: { k: 'v' } })
 *   const result = await myHandler(ctx, { method: 'POST', body: { … } })
 *
 * A ctx.sl / ctx.secrets / ctx.fetch call not covered by `def.capabilities` throws
 * CapabilityError — exactly as it would in production.
 */
export function createFunctionTestContext(opts: CreateFunctionTestContextOptions): FunctionTestContext {
  const def = opts.def || ({} as CreateFunctionTestContextOptions['def'])
  const parsed = parseCapabilities(def.capabilities || [])
  const impl: TestSlImpl = opts.sl || {}
  const logs: FunctionTestContext['logs'] = []

  const gated = (resource: string, op: 'read' | 'write', fn: ((...a: any[]) => any) | undefined, name: string) =>
    async (...args: any[]) => {
      if (!allowsSl(parsed, resource, op)) throw new CapabilityError(`sl:${resource}:${op}`)
      return fn ? fn(...args) : stub(`${resource}.${name}`, args)
    }

  const mem: FunctionTestMemory = opts.memory || createFunctionTestMemory()
  // A memory built before history / transactions / messages existed still works.
  mem.messages = mem.messages || []
  mem.history = mem.history || []
  mem.transactions = mem.transactions || {}
  const ar = impl.appRecords || {}
  const pr = impl.products || {}
  const at = impl.attestations || {}

  // In-memory records with the platform's unique keys (used when no appRecords impl is injected).
  const singletonKey = (f: any) => {
    const t = f.recordType || 'default'
    switch (f.singletonPer) {
      case 'collection': return `${t}:collection`
      case 'product': return f.productId ? `${t}:product:${f.productId}` : null
      case 'variant': return f.productId && f.variantId ? `${t}:variant:${f.productId}:${f.variantId}` : null
      case 'batch': return f.productId && f.batchId ? `${t}:batch:${f.productId}:${f.batchId}` : null
      case 'proof': return f.proofId ? `${t}:proof:${f.proofId}` : null
      default: return null
    }
  }
  const customKey = (f: any) => {
    const c = f.customId == null ? '' : String(f.customId).trim().toLowerCase()
    return c ? [f.recordType || 'default', f.scopeType || '', f.scopeId || '', f.sourceSystem || '', c].join('|') : null
  }
  let nextRecordId = 1
  const memRecords = {
    create: async (fields: any) => {
      const rec = { id: `rec-${nextRecordId++}`, recordType: 'default', data: {}, admin: {}, status: 'active', createdAt: new Date().toISOString(), ...fields }
      mem.records.push(rec)
      return { ...rec }
    },
    claim: async (fields: any) => {
      const sk = singletonKey(fields)
      const ck = customKey(fields)
      if (fields.singletonPer && !sk) throw Object.assign(new Error(`claim: singletonPer "${fields.singletonPer}" needs its anchor id`), { code: 'INVALID_CLAIM' })
      if (!sk && !ck) throw Object.assign(new Error('claim: give the record a unique key — singletonPer (+ anchor) or customId'), { code: 'INVALID_CLAIM' })
      const bySingleton = sk ? mem.records.find((r) => !r.deletedAt && singletonKey(r) === sk) : null
      if (bySingleton) return { record: { ...bySingleton }, created: false, conflict: 'singleton' }
      const byCustom = ck ? mem.records.find((r) => customKey(r) === ck) : null // deleted records keep their customId
      if (byCustom) return { record: { ...byCustom }, created: false, conflict: 'customId' }
      return { record: await memRecords.create(fields), created: true }
    },
    get: async (id: string) => { const r = mem.records.find((x) => x.id === id); return r ? { ...r } : null },
    update: async (id: string, fields: any) => { const r = mem.records.find((x) => x.id === id); if (!r) return null; Object.assign(r, fields); return { ...r } },
    delete: async (id: string) => { const r = mem.records.find((x) => x.id === id); if (r) r.deletedAt = new Date().toISOString(); return {} },
    all: async (recordType: string) => mem.records.filter((r) => !r.deletedAt && r.recordType === recordType).map((r) => ({ ...r })),
    // Numbers in data changed in place, with atLeast / atMost checked after the change (as the platform).
    adjust: async (id: string, by: Record<string, number> = {}, opts: { atLeast?: Record<string, number>; atMost?: Record<string, number> } = {}) => {
      const r = mem.records.find((x) => x.id === id && !x.deletedAt)
      if (!r) throw Object.assign(new Error('Record not found'), { code: 'NOT_FOUND', statusCode: 404 })
      const data = r.data || {}
      const keys = [...new Set([...Object.keys(by), ...Object.keys(opts.atLeast || {}), ...Object.keys(opts.atMost || {})])]
      const bad = keys.find((k) => data[k] != null && typeof data[k] !== 'number')
      if (bad) throw Object.assign(new Error(`data.${bad} isn't a number, so it can't be adjusted`), { code: 'NOT_A_NUMBER', statusCode: 400, key: bad })
      const next: Record<string, number> = {}
      for (const k of keys) next[k] = (data[k] ?? 0) + (by[k] ?? 0)
      const broken = Object.entries(opts.atLeast || {}).some(([k, n]) => next[k] < n) || Object.entries(opts.atMost || {}).some(([k, n]) => next[k] > n)
      if (broken) throw Object.assign(new Error('The change would break its condition (atLeast / atMost)'), { code: 'CONDITION_FAILED', statusCode: 409, current: Object.fromEntries(keys.map((k) => [k, data[k] ?? 0])) })
      r.data = { ...data, ...Object.fromEntries(Object.keys(by).map((k) => [k, next[k]])) }
      return { ...r }
    },
    // count / sum: / avg: / min: / max: over data numbers, grouped by top-level fields or data keys
    // ('data.location'); filters.data (exact) as the platform. A simple stand-in for tests.
    aggregate: async (params: any = {}) => {
      const { groupBy = [], metrics = ['count'], filters = {} } = params || {}
      const rows = mem.records.filter((r) => !r.deletedAt &&
        (!filters.record_type || r.recordType === filters.record_type) &&
        (!filters.status || r.status === filters.status) &&
        Object.entries(filters.data || {}).every(([k, v]) => (Array.isArray(v) ? v.map(String) : [String(v)]).includes(String((r.data || {})[k]))))
      const field = (r: any, f: string) => (f.startsWith('data.') ? (r.data || {})[f.slice(5)] : r[f === 'record_type' ? 'recordType' : f])
      const measure = (set: any[]) => {
        const out: Record<string, number | null> = {}
        for (const m of metrics) {
          if (m === 'count') { out.count = set.length; continue }
          const [fn, key] = String(m).split(':')
          const nums = set.map((r) => (r.data || {})[key]).filter((v) => typeof v === 'number') as number[]
          const sum = nums.reduce((a, b) => a + b, 0)
          out[`${fn}_${key}`] = !nums.length ? null : fn === 'sum' ? sum : fn === 'avg' ? sum / nums.length : fn === 'min' ? Math.min(...nums) : Math.max(...nums)
        }
        return out
      }
      if (!groupBy.length) return measure(rows)
      const buckets = new Map<string, any[]>()
      for (const r of rows) {
        const key = JSON.stringify(groupBy.map((f: string) => field(r, f) ?? null))
        if (!buckets.has(key)) buckets.set(key, [])
        buckets.get(key)!.push(r)
      }
      return { groups: [...buckets].map(([key, set]) => ({ ...Object.fromEntries(groupBy.map((f: string, i: number) => [f, JSON.parse(key)[i]])), ...measure(set) })) }
    },
    // Simple equality filter on top-level fields (recordType, proofId, customId, status, …).
    query: async (params: any = {}) => {
      const { limit, offset, sort, ...where } = params || {}
      const all = mem.records.filter((r) => !r.deletedAt && Object.entries(where).every(([k, v]) => r[k] === v))
      const from = offset || 0
      const size = limit || 200
      const data = all.slice(from, from + size).map((r) => ({ ...r }))
      // Same envelope as the platform: { data, pagination }.
      return { data, pagination: { total: all.length, limit: size, offset: from, hasMore: from + data.length < all.length } }
    },
  }
  // The app's history, in memory (newest first when read, like the platform).
  let nextEventId = 1
  const memLog = (type: string, data: Record<string, any> = {}, opts: { entityId?: string } = {}) => {
    if (typeof type !== 'string' || !/^[a-z][a-z0-9._-]{0,63}$/.test(type)) throw Object.assign(new Error('history type: lowercase letters, digits and . _ - (e.g. "stock.moved")'), { code: 'INVALID_INPUT', statusCode: 400 })
    const ev = { id: `ev-${nextEventId++}`, at: new Date().toISOString(), type, entityId: opts.entityId ?? null, data: data || {}, actorType: null, actorId: null }
    mem.history.push(ev)
    return { id: ev.id }
  }
  const memHistoryQuery = async (params: any = {}) => {
    const types = params.types == null ? null : (Array.isArray(params.types) ? params.types : [params.types])
    return mem.history
      .filter((e) => (!types || types.includes(e.type)) && (params.entityId == null || e.entityId === params.entityId) &&
        Object.entries(params.data || {}).every(([k, v]) => (Array.isArray(v) ? v.map(String) : [String(v)]).includes(String(e.data[k]))))
      .slice().reverse().slice(0, params.limit || 100).map((e) => ({ ...e }))
  }

  // All ops or none, like the platform: records are restored when an op fails; a repeat of an
  // idempotencyKey replays the first results.
  const memTransaction = async (ops: any[], opts: { idempotencyKey?: string } = {}) => {
    const key = opts.idempotencyKey
    if (key && mem.transactions[key]) return { results: mem.transactions[key], replayed: true }
    const before = JSON.parse(JSON.stringify(mem.records))
    const historyBefore = mem.history.length
    const results: any[] = []
    for (let i = 0; i < ops.length; i++) {
      const o = ops[i] || {}
      try {
        if (o.op === 'create') results.push(await memRecords.create(o.record || {}))
        else if (o.op === 'update') results.push(await memRecords.update(o.recordId, o.fields || {}))
        else if (o.op === 'adjust') results.push(await memRecords.adjust(o.recordId, o.by, { atLeast: o.atLeast, atMost: o.atMost }))
        else if (o.op === 'delete') { await memRecords.delete(o.recordId); results.push({ deleted: o.recordId }) }
        else if (o.op === 'log') results.push({ logged: memLog(o.type, o.data, { entityId: o.entityId }).id })
        else throw Object.assign(new Error(`ops[${i}].op must be create, update, adjust, delete or log`), { code: 'INVALID_INPUT', statusCode: 400 })
      } catch (err: any) {
        mem.records.splice(0, mem.records.length, ...before)
        mem.history.splice(historyBefore)
        throw Object.assign(err, { opIndex: i })
      }
    }
    if (key) mem.transactions[key] = results
    return { results, replayed: false }
  }

  const recordsFn = (name: keyof typeof memRecords | 'upsert' | 'listTypes') =>
    (ar as any)[name] ? (ar as any)[name].bind(ar) : (impl.appRecords ? undefined : (memRecords as any)[name])

  const sl: any = {
    appRecords: {
      create: gated('records', 'write', recordsFn('create'), 'create'),
      claim: gated('records', 'write', recordsFn('claim'), 'claim'),
      update: gated('records', 'write', recordsFn('update'), 'update'),
      upsert: gated('records', 'write', recordsFn('upsert'), 'upsert'),
      delete: gated('records', 'write', recordsFn('delete'), 'delete'),
      get: gated('records', 'read', recordsFn('get'), 'get'),
      query: gated('records', 'read', recordsFn('query'), 'query'),
      listTypes: gated('records', 'read', recordsFn('listTypes'), 'listTypes'),
      adjust: gated('records', 'write', recordsFn('adjust'), 'adjust'),
      aggregate: gated('records', 'read', recordsFn('aggregate'), 'aggregate'),
      all: gated('records', 'read', recordsFn('all'), 'all'),
    },
    userGroups: {
      members: gated('usergroups', 'read', impl.userGroups && impl.userGroups.members ? impl.userGroups.members.bind(impl.userGroups) : async (keys: string[] = []) =>
        (opts.people || []).filter((p) => !keys.length || p.userGroups.some((k) => keys.includes(k)))
          .map((p) => ({ userId: p.userId, name: p.name ?? null, email: p.email ?? null, userGroups: keys.length ? p.userGroups.filter((k) => keys.includes(k)) : [...p.userGroups] })), 'members'),
    },
    // Pickers, in memory: a type's records by the platform's conventions (label from data.label, then
    // name, then title; order from sortOrder), or a value list from `valueLists`.
    appOptions: {
      get: gated('records', 'read', impl.appOptions && impl.appOptions.get ? impl.appOptions.get.bind(impl.appOptions) : (impl.appRecords ? undefined : async (source: string) => {
        const m = /^(type|list):(.+)$/.exec(String(source || ''))
        if (!m) throw Object.assign(new Error('Say what to list: type:<record type> or list:<list id>'), { code: 'BAD_SOURCE' })
        let items: Array<{ id: string; label: string; active: boolean; order: number | null }>
        if (m[1] === 'list') {
          const values = (opts.valueLists || {})[m[2]]
          if (!values) throw Object.assign(new Error(`No list "${m[2]}" (pass it in valueLists)`), { code: 'NO_SUCH_LIST' })
          items = values.map((v, i) => ({ id: v.code, label: v.label || v.code, active: v.active !== false, order: i }))
        } else {
          items = mem.records.filter((r) => !r.deletedAt && r.recordType === m[2]).map((r) => {
            const d = r.data || {}
            const order = d.sortOrder ?? d.order
            return { id: r.id, label: String(d.label ?? d.name ?? d.title ?? r.ref ?? r.id), active: !['inactive', 'archived'].includes(r.status || 'active'), order: typeof order === 'number' ? order : null }
          }).sort((a, b) => (a.order ?? Infinity) - (b.order ?? Infinity) || a.label.localeCompare(b.label))
        }
        return { items, mode: 'all', version: String(items.length) }
      }), 'get'),
    },
    transaction: gated('records', 'write', impl.transaction ? impl.transaction : (impl.appRecords ? undefined : async (ops: any[], opts?: any) => {
      if (Array.isArray(ops) && ops.some((o) => o && o.op === 'log') && !allowsSl(parsed, 'history', 'write')) throw new CapabilityError('sl:history:write')
      return memTransaction(ops, opts)
    }), 'transaction'),
    history: {
      log: gated('history', 'write', async (type: string, data?: any, opts?: any) => memLog(type, data, opts), 'log'),
      query: gated('history', 'read', memHistoryQuery, 'query'),
    },
    products: {
      get: gated('products', 'read', pr.get && pr.get.bind(pr), 'get'),
      query: gated('products', 'read', pr.query && pr.query.bind(pr), 'query'),
      create: gated('products', 'write', pr.create && pr.create.bind(pr), 'create'),
      update: gated('products', 'write', pr.update && pr.update.bind(pr), 'update'),
    },
    attestations: {
      create: gated('attestations', 'write', at.create && at.create.bind(at), 'create'),
    },
  }

  // appData — own-data (capability-gated only, no role gate). Delegates to a provided impl, else a
  // built-in in-memory store so read-modify-write (e.g. a counter) works across calls in one test.
  const ad = impl.appData || {}
  const memConfig: Record<string, any> = {}
  const memData: Record<string, any> = {}
  const deepMerge = (t: any, s: any) => { for (const k of Object.keys(s || {})) t[k] = (s[k] && typeof s[k] === 'object' && !Array.isArray(s[k])) ? deepMerge(t[k] || {}, s[k]) : s[k]; return t }
  const makeAppData = () => ({
    get: gated('data', 'read', ad.get ? ad.get.bind(ad) : (async () => ({ ...memConfig })), 'get'),
    set: gated('data', 'write', ad.set ? ad.set.bind(ad) : (async (data: any) => deepMerge(memConfig, data)), 'set'),
    getData: gated('data', 'read', ad.getData ? ad.getData.bind(ad) : (async (opts: any = {}) => (opts.dataId ? memData[opts.dataId] : Object.values(memData))), 'getData'),
    setData: gated('data', 'write', ad.setData ? ad.setData.bind(ad) : (async (data: any, opts: any = {}) => { if (opts.dataId) memData[opts.dataId] = data; return data }), 'setData'),
    delete: gated('data', 'write', ad.delete ? ad.delete.bind(ad) : (async (opts: any = {}) => { if (opts.dataId) delete memData[opts.dataId]; else for (const k of Object.keys(memConfig)) delete memConfig[k] }), 'delete'),
  })
  sl.appData = Object.assign(makeAppData(), { global: makeAppData(), collection: makeAppData() })

  const cn = impl.counters || {}
  sl.counters = {
    next: gated('data', 'write', cn.next ? cn.next.bind(cn) : (async (name: string, o: any = {}) => {
      const start = o.start ?? 1
      const by = o.by ?? 1
      mem.counters[name] = mem.counters[name] == null ? start : mem.counters[name] + by
      return mem.counters[name]
    }), 'counters.next'),
    get: gated('data', 'read', cn.get ? cn.get.bind(cn) : (async (name: string) => mem.counters[name] ?? null), 'counters.get'),
  }

  const tg = impl.tags || {}
  sl.tags = {
    resolve: gated('tags', 'read', tg.resolve ? tg.resolve.bind(tg) : (async (id: string) => {
      const s = String(id || '')
      const i = s.indexOf('-')
      if (i <= 0 || i >= s.length - 1) return null
      if (opts.knownTags && !opts.knownTags.includes(s)) return null
      return { id: s, claimSetId: s.slice(0, i), code: s.slice(i + 1) }
    }), 'tags.resolve'),
  }

  const ct = impl.contacts || {}
  const fillable = ['firstName', 'lastName', 'displayName', 'company', 'locale', 'timezone']
  sl.contacts = {
    upsert: gated('contacts', 'write', ct.upsert ? ct.upsert.bind(ct) : (async (d: any = {}) => {
      const email = d.email ? String(d.email).trim().toLowerCase() : undefined
      const phone = d.phone ? String(d.phone).replace(/[^\d+]/g, '') : undefined
      if (!email && !phone) throw Object.assign(new Error('contacts.upsert: an email or phone is required'), { code: 'CONTACT_IDENTITY_REQUIRED' })
      const found = mem.contacts.find((c) => (email && c.email === email) || (phone && c.phone === phone))
      if (found) {
        for (const k of fillable) if (d[k] && !found[k]) found[k] = d[k]
        found.customFields = { ...(d.customFields || {}), ...(found.customFields || {}) }
        return { contactId: found.contactId, created: false }
      }
      const contactId = `contact-${mem.contacts.length + 1}`
      mem.contacts.push({ ...d, email, phone, contactId })
      return { contactId, created: true }
    }), 'contacts.upsert'),
    forCaller: gated('contacts', 'write', ct.forCaller ? ct.forCaller.bind(ct) : (async () => (opts.caller && opts.caller.userId ? { id: `contact-of-${opts.caller.userId}`, contactId: `contact-of-${opts.caller.userId}`, email: null, phone: null, firstName: null, lastName: null, displayName: null, tags: [], customFields: {} } : null)), 'contacts.forCaller'),
  }

  const it = impl.interactions || {}
  sl.interactions = {
    record: gated('interactions', 'write', it.record ? it.record.bind(it) : (async (event: any = {}) => {
      if (!event.interactionId || (opts.knownInteractionTypes && !opts.knownInteractionTypes.includes(event.interactionId))) {
        throw Object.assign(new Error(`"${event.interactionId}" is not an interaction type of this app`), { code: 'INTERACTION_TYPE_NOT_FOUND' })
      }
      const eventId = `event-${mem.interactions.length + 1}`
      mem.interactions.push({ ...event, eventId, userId: (opts.caller && opts.caller.userId) || null })
      return { eventId }
    }), 'interactions.record'),
  }
  sl.app = (appId: string) => {
    const other = (impl.app && impl.app(appId)) || {}
    const od = other.data || {}
    return {
      data: {
        get: gated('data', 'read', od.get ? od.get.bind(od) : (async () => null), 'app.get'),
        getData: gated('data', 'read', od.getData ? od.getData.bind(od) : (async () => []), 'app.getData'),
      },
    }
  }

  // Bookings — an injected impl, else the in-memory engine (same rules as the platform).
  if (!mem.bookings) mem.bookings = createBookingsMemory() // a memory made before bookings existed
  const callerContactId = opts.caller?.contactId ?? (opts.caller?.userId ? `contact-of-${opts.caller.userId}` : null)
  // Messages: the server's checks and answers (prove server/services/functions/messages.js), nothing sent.
  sl.messages = {
    send: gated('messages', 'write', async (input: ServerFunctionMessage): Promise<ServerFunctionMessageResult> => {
      const i: any = input && typeof input === 'object' ? input : {}
      const bad = (message: string) => Object.assign(new Error(message), { code: 'BAD_REQUEST', status: 400 })
      const text = (v: any) => typeof v === 'string' && !!v.trim()
      if (text(i.templateId) === (i.message != null)) throw bad('Give either templateId or message: { subject, body }')
      if (i.message != null && !text(i.message.body)) throw bad('message.body is required')
      const channel = i.channel ?? 'preferred'
      if (!['preferred', 'email', 'sms', 'whatsapp', 'push', 'wallet'].includes(channel)) throw bad('channel must be one of preferred, email, sms, whatsapp, push, wallet')
      if (i.about != null && !(text(i.about.type) && text(i.about.id))) throw bad('about needs a type and an id')
      if (i.replies != null) {
        if (i.replies !== 'app') throw bad("replies takes 'app': what they write back comes to this app")
        if (!allowsSl(parsed, 'replies', 'read')) throw new CapabilityError('sl:replies:read')
        if (!i.about) throw bad("replies: 'app' needs about: { type, id }, so a reply says what it answers")
        if (i.about.appId != null && i.about.appId !== (opts.appId || 'test-app')) throw bad("replies: 'app' needs about to be one of this app's own records")
      }
      if (i.to !== 'caller' && !text(i.contactId)) throw bad("Say who to message: contactId, or to: 'caller'")
      const contactId = i.to === 'caller' ? callerContactId : i.contactId.trim()
      if (!contactId) return { ok: false, reason: 'no_contact' }
      if (impl.messages && impl.messages.send) return impl.messages.send(i)
      const sent = channel === 'preferred' ? 'email' : channel
      const messageId = `message-${mem.messages.length + 1}`
      mem.messages.push({ ...i, messageId, contactId, channel: sent })
      return { ok: true, channel: sent, messageId, ...(i.replies ? { repliesTo: ['email', 'sms', 'whatsapp'].includes(sent) ? 'app' as const : null } : {}) }
    }, 'messages.send'),
  }

  const bk: any = impl.bookings || bookingsMemoryImpl(mem.bookings, { contactId: callerContactId, userId: opts.caller?.userId ?? null })
  const bkFn = (obj: any, name: string) => (obj && typeof obj[name] === 'function' ? obj[name].bind(obj) : undefined)
  const BOOKING_READS = new Set(['get', 'query', 'mine', 'freebusy', 'door', 'tickets'])
  sl.bookings = {}
  for (const m of ['create', 'get', 'query', 'mine', 'update', 'confirm', 'cancel', 'move', 'extendHold', 'complete', 'noShow', 'reopen', 'freebusy', 'message', 'checkout', 'refund', 'door', 'arrivals', 'tickets']) {
    sl.bookings[m] = gated('bookings', BOOKING_READS.has(m) ? 'read' : 'write', bkFn(bk, m), `bookings.${m}`)
  }
  // In memory only (no Stripe): the payment for a checkout arrives, as Stripe's webhook would make it.
  if (!impl.bookings) sl.bookings.payWith = bkFn(bk, 'payWith')
  sl.bookings.slots = {}
  for (const m of ['create', 'createMany', 'get', 'query', 'update', 'delete']) {
    sl.bookings.slots[m] = gated('bookings', m === 'get' || m === 'query' ? 'read' : 'write', bkFn(bk.slots, m), `bookings.slots.${m}`)
  }
  sl.bookings.blocks = {}
  for (const m of ['create', 'query', 'delete']) {
    sl.bookings.blocks[m] = gated('bookings', m === 'query' ? 'read' : 'write', bkFn(bk.blocks, m), `bookings.blocks.${m}`)
  }

  // Work orders, stock, bills of materials, made-from: capability + collection authority, as in production.
  const OPERATIONS: Record<string, { resource: string; reads: string[]; writes: string[] }> = {
    workOrders: { resource: 'workorders', reads: ['get', 'list'], writes: ['create', 'update', 'setStatus', 'remove', 'startStage', 'progress', 'completeStage', 'skipStage', 'reopenStage', 'planStage', 'setStages'] },
    stock: { resource: 'stock', reads: ['lines', 'totals', 'where', 'position', 'short', 'movements', 'minimums', 'low'], writes: ['setMinimums', 'receive', 'produce', 'consume', 'move', 'allocate', 'release', 'hold', 'unhold', 'adjust'] },
    boms: { resource: 'boms', reads: ['current', 'versions', 'whereUsed', 'explode'], writes: ['set', 'end'] },
    madeFrom: { resource: 'madefrom', reads: ['of', 'usedIn', 'trace'], writes: ['record', 'end'] },
  }
  const triggerType: string = (def.trigger && def.trigger.type) || 'http'
  const hasCollectionAuthority = triggerType !== 'http' || def.authority === 'collection'
  const needAuthority = () => {
    if (!hasCollectionAuthority) throw Object.assign(new Error('This needs collection authority: declare the function with authority "collection"'), { code: 'NEEDS_COLLECTION_AUTHORITY', status: 403 })
  }
  for (const [group, g] of Object.entries(OPERATIONS)) {
    sl[group] = {}
    const given: any = (impl as any)[group] || {}
    for (const m of [...g.reads, ...g.writes]) {
      const op: 'read' | 'write' = g.reads.includes(m) ? 'read' : 'write'
      sl[group][m] = async (...args: any[]) => {
        if (!allowsSl(parsed, g.resource, op)) throw new CapabilityError(`sl:${g.resource}:${op}`)
        needAuthority()
        return typeof given[m] === 'function' ? given[m](...args) : stub(`${group}.${m}`, args)
      }
    }
  }
  // Companies: capability + collection authority, as in production. No delete or merge from a function.
  {
    const given: any = impl.companies || {}
    const co = (path: string, op: 'read' | 'write', fn: any) => async (...args: any[]) => {
      if (!allowsSl(parsed, 'companies', op)) throw new CapabilityError(`sl:companies:${op}`)
      needAuthority()
      return typeof fn === 'function' ? fn(...args) : stub(`companies.${path}`, args)
    }
    sl.companies = { contacts: {} }
    for (const m of ['list', 'get', 'byDomain', 'forContact']) sl.companies[m] = co(m, 'read', given[m])
    for (const m of ['create', 'update']) sl.companies[m] = co(m, 'write', given[m])
    const people: any = given.contacts || {}
    sl.companies.contacts.list = co('contacts.list', 'read', people.list)
    for (const m of ['add', 'update', 'remove']) sl.companies.contacts[m] = co(`contacts.${m}`, 'write', people[m])
  }

  sl.operations = {
    // Each step must be a write this function may make; with no impl, the steps run one by one through
    // the methods above (so your stand-ins are called), without the all-or-nothing the platform gives.
    transaction: async (steps: Array<{ op: string; args?: any[] }>) => {
      if (!Array.isArray(steps) || !steps.length) throw Object.assign(new Error('A transaction needs at least one step'), { code: 'INVALID_INPUT' })
      for (const st of steps) {
        const [group, m] = String((st && st.op) || '').split('.')
        const g = OPERATIONS[group]
        if (!g || ![...g.reads, ...g.writes].includes(m)) throw Object.assign(new Error(`There is no "${st && st.op}"`), { code: 'UNKNOWN_OP' })
        if (g.reads.includes(m)) throw Object.assign(new Error(`${st.op} only reads. Do reads outside the transaction`), { code: 'INVALID_INPUT' })
        if (!allowsSl(parsed, g.resource, 'write')) throw new CapabilityError(`sl:${g.resource}:write`)
      }
      needAuthority()
      const own = impl.operations && impl.operations.transaction
      if (typeof own === 'function') return own(steps as any)
      const results: any[] = []
      for (const st of steps) { const [group, m] = st.op.split('.'); results.push(await sl[group][m](...(st.args || []))) }
      return { results }
    },
  }

  // People and conversations: the permission each call asks for, as the platform's own table has it. Every
  // call needs collection authority but those of the groups and names listed under `anyAuthority`.
  const PEOPLE: Record<string, Record<string, string>> = {
    contacts: { get: 'allcontacts:read', list: 'allcontacts:read', search: 'allcontacts:read', lookup: 'allcontacts:read', query: 'allcontacts:read', queryFields: 'allcontacts:read', create: 'allcontacts:write', update: 'allcontacts:write', remove: 'allcontacts:write' },
    companies: { query: 'companies:read', queryFields: 'companies:read', suggestions: 'allcontacts:read' },
    userGroups: { list: 'usergroups:read', get: 'usergroups:read', ofUser: 'usergroups:read', history: 'usergroups:read', addMember: 'usergroups:write', removeMember: 'usergroups:write' },
    comms: { preferences: 'consent:read', channels: 'consent:read' },
    team: { notify: 'team:write' },
    cases: { get: 'cases:read', query: 'cases:read', entries: 'cases:read', aggregate: 'cases:read', summary: 'cases:read', create: 'cases:write', update: 'cases:write', addEntry: 'cases:write', erase: 'cases:erase' },
    threads: { get: 'threads:read', list: 'threads:read', query: 'threads:read', queryFields: 'threads:read', aggregate: 'threads:read', create: 'threads:write', update: 'threads:write', reply: 'threads:write', removeReply: 'threads:write', remove: 'threads:write' },
    conversations: { query: 'conversations:read', queryFields: 'conversations:read', about: 'conversations:read' },
    replies: { get: 'replies:read', list: 'replies:read', file: 'replies:read' },
    files: { get: 'files:read', read: 'files:read', link: 'files:read', list: 'files:read', create: 'files:write', fetch: 'files:write', extract: 'files:write', keep: 'files:write', remove: 'files:write' },
  }
  const anyAuthority = (group: string, m: string) =>
    group === 'team' || group === 'files' || (group === 'threads' && ['get', 'list', 'create', 'update', 'reply', 'removeReply'].includes(m))
  const mayUse = (capability: string) => {
    const [resource, op] = capability.split(':')
    if (!allowsSl(parsed, resource, op as 'read' | 'write' | 'erase')) throw new CapabilityError(`sl:${capability}`)
  }
  // A query that brings in a linked thing (`expand`) needs the permission to read that thing.
  const EXPANDS: Record<string, string> = { contact: 'allcontacts:read', company: 'companies:read', product: 'products:read' }
  for (const [group, calls] of Object.entries(PEOPLE)) {
    const given: any = (impl as any)[group] || {}
    sl[group] = sl[group] || {}
    for (const [m, capability] of Object.entries(calls)) {
      sl[group][m] = async (...args: any[]) => {
        mayUse(capability)
        if (group === 'replies' && m === 'file') mayUse('files:write')
        if (!anyAuthority(group, m)) needAuthority()
        if (m === 'query' && args[0] && args[0].expand) {
          const names: string[] = Array.isArray(args[0].expand) ? args[0].expand : Object.keys(args[0].expand)
          for (const name of names) if (EXPANDS[name]) mayUse(EXPANDS[name])
        }
        if (typeof given[m] === 'function') return given[m](...args)
        return group === 'team' ? { ok: true, sent: 1 } : stub(`${group}.${m}`, args)
      }
    }
  }

  // Shared files: what the caller may open needs no collection authority; the business's shares do.
  {
    const given: any = (impl.assets && impl.assets.shares) || {}
    const own = ['mine', 'open', 'download']
    const shares: any = {}
    for (const m of [...own, 'list', 'get', 'create', 'update', 'revoke']) {
      shares[m] = async (...args: any[]) => {
        mayUse(`assetshares:${['create', 'update', 'revoke'].includes(m) ? 'write' : 'read'}`)
        if (!own.includes(m)) needAuthority()
        return typeof given[m] === 'function' ? given[m](...args) : stub(`assets.shares.${m}`, args)
      }
    }
    sl.assets = { ...(sl.assets || {}), shares }
  }

  const secretsMap = opts.secrets || {}
  const baseFetch: any = opts.fetch || (typeof fetch !== 'undefined' ? fetch : undefined)
  const via: any = (def.trigger && def.trigger.type) || 'http'
  const caller = opts.caller || {}

  return {
    collectionId: opts.collectionId || 'test-collection',
    appId: opts.appId || 'test-app',
    sl,
    secrets: {
      async get(ref: string): Promise<string | null> {
        if (!parsed.secrets.has(ref)) throw new CapabilityError(`secrets:${ref}`)
        return Object.prototype.hasOwnProperty.call(secretsMap, ref) ? secretsMap[ref] : null
      },
      // App-scoped read — in tests it resolves from the same provided secrets map.
      async app(ref: string): Promise<string | null> {
        if (!parsed.secrets.has(ref)) throw new CapabilityError(`secrets:${ref}`)
        return Object.prototype.hasOwnProperty.call(secretsMap, ref) ? secretsMap[ref] : null
      },
    },
    caller: {
      userId: caller.userId ?? null,
      anonymous: caller.anonymous ?? !caller.userId,
      origin: caller.origin ?? null,
      ip: caller.ip ?? null,
      via,
      userGroups: Object.freeze([...(caller.userGroups || [])]),
    },
    fetch: (async (input: any, init?: any) => {
      let host = ''
      try { host = new URL(typeof input === 'string' ? input : input.url).host } catch { /* bad URL → denied */ }
      const allowed = parsed.networkAll || (!!host && parsed.networkHosts.has(host.toLowerCase()))
      if (!allowed) throw new CapabilityError(host ? `network:${host}` : 'network')
      if (!baseFetch) throw new Error('fetch is not available in this environment; pass opts.fetch')
      return baseFetch(input, init)
    }) as any,
    log: (message: string, data?: Record<string, any>) => {
      logs.push({ at: new Date().toISOString(), message: String(message), ...(data ? { data } : {}) })
    },
    inputs: Object.freeze({ ...(opts.inputs || {}) }),
    logs,
    memory: mem,
  }
}
