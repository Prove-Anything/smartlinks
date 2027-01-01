// src/reports.ts
//
// Small helpers for building a report on the standard query (docs/reports.md). The server does the
// counting; these are the few things every report page then needs and every app used to write for
// itself: a line with no gaps in it, "against the period before", and a spreadsheet file that is safe to
// open. All pure: no calls, no DOM.

import type { QueryAggregate, QueryWhere } from './types/query'
import type { ReportPeriodName, ReportResponds } from './types/appManifest'

/** The periods a date can be grouped by. */
export type ReportPeriod = 'day' | 'week' | 'month' | 'year'

/** A calendar day (`"2026-12-01"`, `"2026-12"`, `"2026"`) or a moment (a Date, an ISO time, milliseconds). */
export type ReportDate = string | number | Date

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

/** The calendar day of a moment, in a time zone, as a UTC date at midnight (so day arithmetic is plain). */
function calendarDay(value: ReportDate, timeZone?: string): Date {
  // "2026-12-27" is already a calendar day: it means that day wherever the reader is.
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.trim())) {
    const [y, m, d] = value.trim().split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, d))
  }
  if (typeof value === 'string' && /^\d{4}-\d{2}$/.test(value.trim())) {
    const [y, m] = value.trim().split('-').map(Number)
    return new Date(Date.UTC(y, m - 1, 1))
  }
  if (typeof value === 'string' && /^\d{4}$/.test(value.trim())) return new Date(Date.UTC(Number(value.trim()), 0, 1))
  const at = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(at.getTime())) throw new Error(`reports: "${String(value)}" is not a date`)
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timeZone || 'UTC', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at)
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  return new Date(Date.UTC(get('year'), get('month') - 1, get('day')))
}

const startOf = (day: Date, by: ReportPeriod): Date => {
  const y = day.getUTCFullYear()
  const m = day.getUTCMonth()
  if (by === 'year') return new Date(Date.UTC(y, 0, 1))
  if (by === 'month') return new Date(Date.UTC(y, m, 1))
  if (by === 'week') return new Date(Date.UTC(y, m, day.getUTCDate() - ((day.getUTCDay() + 6) % 7))) // back to Monday
  return new Date(Date.UTC(y, m, day.getUTCDate()))
}

const next = (start: Date, by: ReportPeriod): Date => {
  const y = start.getUTCFullYear()
  const m = start.getUTCMonth()
  const d = start.getUTCDate()
  if (by === 'year') return new Date(Date.UTC(y + 1, 0, 1))
  if (by === 'month') return new Date(Date.UTC(y, m + 1, 1))
  return new Date(Date.UTC(y, m, d + (by === 'week' ? 7 : 1)))
}

const labelOf = (start: Date, by: ReportPeriod): string => {
  const y = pad(start.getUTCFullYear(), 4)
  if (by === 'year') return y
  if (by === 'month') return `${y}-${pad(start.getUTCMonth() + 1)}`
  return `${y}-${pad(start.getUTCMonth() + 1)}-${pad(start.getUTCDate())}`
}

/**
 * Every period from `from` to `to`, both included, written the way a grouped query returns them:
 * `"2026-12-27"` for a day, the Monday's date for a week, `"2026-12"` for a month, `"2026"` for a year.
 *
 * `from` and `to` are calendar days (`"2026-12-01"`), or moments (a Date, an ISO time), read in
 * `timeZone` (the one the query was asked in; UTC when left out). At most 2,000 periods.
 *
 * @example
 * ```typescript
 * reports.periods({ from: '2026-11-15', to: '2027-01-10', by: 'month' }) // ['2026-11', '2026-12', '2027-01']
 * ```
 */
export function periods(opts: { from: ReportDate; to: ReportDate; by: ReportPeriod; timeZone?: string }): string[] {
  const { from, to, by, timeZone } = opts
  const end = startOf(calendarDay(to, timeZone), by)
  const out: string[] = []
  for (let at = startOf(calendarDay(from, timeZone), by); at.getTime() <= end.getTime(); at = next(at, by)) {
    out.push(labelOf(at, by))
    if (out.length >= 2000) break
  }
  return out
}

/**
 * A grouped answer with no gaps: one group for every period from `from` to `to`, in order. A grouped
 * query returns only the periods that have rows, so a quiet month is missing and a chart drawn from it
 * lies about time. A period with no rows gets `zero` (default: 0 for every total found in the answer).
 *
 * For an answer grouped by ONE date. With a second group (by month and by status), fill each series
 * separately.
 *
 * @example
 * ```typescript
 * const answer = await orders.admin.query({ collectionId, where: { paidAt: { gte: '-6 months' } },
 *   groupBy: [{ field: 'paidAt', by: 'month' }], aggregates: { orders: { count: true }, sales: { sum: 'total' } }, timeZone })
 * const line = reports.fillPeriods(answer.groups, { field: 'paidAt', by: 'month', from: sixMonthsAgo, to: new Date(), timeZone })
 * // [{ paidAt: '2026-07', orders: 12, sales: 48200 }, { paidAt: '2026-08', orders: 0, sales: 0 }, …]
 * ```
 */
export function fillPeriods<G extends Record<string, unknown>>(
  groups: G[],
  opts: { field: string; by: ReportPeriod; from: ReportDate; to: ReportDate; timeZone?: string; zero?: Record<string, unknown> },
): G[] {
  const { field, by, from, to, timeZone } = opts
  const have = new Map<string, G>()
  for (const g of groups || []) if (typeof g[field] === 'string') have.set(g[field] as string, g)
  let zero = opts.zero
  if (!zero) {
    zero = {}
    for (const g of groups || []) for (const [k, v] of Object.entries(g)) if (k !== field && typeof v === 'number') zero[k] = 0
  }
  return periods({ from, to, by, timeZone }).map((label) => have.get(label) || ({ ...zero, [field]: label } as G))
}

const SPAN = /^\s*(\d{1,4})\s*(minute|hour|day|week|month|year)s?\s*$/i

/**
 * One total asked twice in the same call: for the last `span`, and for the same length of time just
 * before it. Put the result in `aggregates` and read both numbers from the one group that comes back:
 * `name` and `nameBefore`. `field` is the date to go by; `span` is a number and a unit: `"30 days"`,
 * `"12 months"`.
 *
 * @example
 * ```typescript
 * const answer = await contacts.admin.query({ collectionId,
 *   aggregates: reports.againstBefore({ name: 'added', total: { count: true }, field: 'createdAt', span: '30 days' }) })
 * const { added, addedBefore } = answer.groups[0]            // 37 and 41
 * reports.change({ now: added, before: addedBefore })         // { difference: -4, percent: -9.8 }
 * ```
 */
export function againstBefore(opts: { name: string; total: QueryAggregate; field: string; span: string }): Record<string, QueryAggregate> {
  const { name, total, field: dateField, span } = opts
  const m = SPAN.exec(span)
  if (!m) throw new Error(`reports.againstBefore: "${span}" is not a length of time. Use a number and a unit: "30 days", "12 months"`)
  const n = Number(m[1])
  const unit = `${m[2].toLowerCase()}s`
  const { where, ...kind } = total as Record<string, unknown> & { where?: QueryWhere }
  const within = (range: Record<string, string>): QueryWhere => (where ? { and: [where, { [dateField]: range }] } : { [dateField]: range })
  return {
    [name]: { ...kind, where: within({ gte: `-${n} ${unit}` }) } as unknown as QueryAggregate,
    [`${name}Before`]: { ...kind, where: within({ gte: `-${n * 2} ${unit}`, lt: `-${n} ${unit}` }) } as unknown as QueryAggregate,
  }
}

/**
 * How a number moved against the one before: the difference, and the change as a percentage to one
 * decimal place. `percent` is null when there is nothing to compare with (before is 0, or either is not
 * a number): show "new", not "+∞%".
 */
export function change(values: { now: unknown; before: unknown }): { difference: number | null; percent: number | null } {
  const { now, before } = values || ({} as { now: unknown; before: unknown })
  const a = typeof now === 'number' && Number.isFinite(now) ? now : null
  const b = typeof before === 'number' && Number.isFinite(before) ? before : null
  if (a === null || b === null) return { difference: null, percent: null }
  return { difference: a - b, percent: b === 0 ? null : Math.round(((a - b) / Math.abs(b)) * 1000) / 10 }
}

/** One column of a spreadsheet file: a key (or a path), with the heading to give it, or a function. */
export type CsvColumn<T = Record<string, unknown>> = string | { key: string; label?: string; value?: (row: T) => unknown }

/** A value by key. A key with dots is first read as it is ("data.status", as a query returns it), then as a path ("product.name"). */
function reach(row: any, key: string): unknown {
  if (row == null) return undefined
  if (Object.prototype.hasOwnProperty.call(row, key)) return row[key]
  let at = row
  for (const part of key.split('.')) {
    if (at == null || typeof at !== 'object') return undefined
    at = at[part]
  }
  return at
}

function cell(value: unknown): string {
  let s: string
  if (value === undefined || value === null) s = ''
  else if (value instanceof Date) s = value.toISOString()
  else if (typeof value === 'object') s = JSON.stringify(value)
  else s = String(value)
  // A cell a spreadsheet would run as a formula (=, +, -, @ first) is written as text. A plain number or
  // a phone number (+44 7700 900123) is left alone: with no letters in it there is nothing to run.
  if (/^[=+\-@\t\r]/.test(s) && !/^[+-]?[\d\s().,-]+$/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * Rows as a spreadsheet file (CSV), safe to open: a value that a spreadsheet would run as a formula is
 * written as text, and quotes, commas and line breaks are escaped. Works on a query's `items` and on its
 * `groups`.
 *
 * `columns` picks and names them (`'data.status'`, or `{ key: 'product.name', label: 'Product' }`, or
 * `{ key: 'sales', label: 'Sales', value: (row) => row.sales / 100 }`). Left out, the columns are the
 * keys of the first row. `product.name` reaches into an expanded link. For Excel to read accents and symbols, put `'\uFEFF'` in front when saving.
 *
 * @example
 * ```typescript
 * const csv = reports.toCsv(answer.groups, { columns: [{ key: 'product.name', label: 'Product' }, { key: 'units', label: 'Units sold' }] })
 * const file = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' })
 * ```
 */
export function toCsv<T extends Record<string, unknown>>(rows: T[], opts: { columns?: Array<CsvColumn<T>> } = {}): string {
  const columns = opts.columns
  const list = rows || []
  const cols = (columns && columns.length ? columns : Object.keys(list[0] || {})).map((c) => (typeof c === 'string' ? { key: c } : c)) as Array<{ key: string; label?: string; value?: (row: T) => unknown }>
  const lines = [cols.map((c) => cell(c.label ?? c.key)).join(',')]
  for (const row of list) lines.push(cols.map((c) => cell(c.value ? c.value(row) : reach(row, c.key))).join(','))
  return lines.join('\r\n')
}

// -----------------------------------------------------------------------------
// What the reader chose: a report's conditions
// -----------------------------------------------------------------------------

/** Every named period, in the order a picker shows them. */
export const REPORT_PERIODS: ReportPeriodName[] = [
  'today', 'yesterday', 'last-7-days', 'last-30-days', 'last-90-days',
  'this-week', 'last-week', 'this-month', 'last-month',
  'this-quarter', 'last-quarter', 'this-year', 'last-year', 'last-12-months',
]

/** A stretch of whole days. `range` is the same stretch as two moments, for a `where` on a date and time. */
export interface ReportSpan {
  /** The first day, `2026-12-01`. */
  from: string
  /** The last day, included. */
  to: string
  /** `{ gte, lt }`: from the start of `from` to the start of the day after `to`, in the report's time zone. */
  range: { gte: string; lt: string }
}

/** What the reader chose for a report, worked out and ready to put in a query. */
export interface ReportConditions extends ReportSpan {
  /** The named period, or `custom` for the reader's own dates. */
  period: ReportPeriodName | 'custom'
  /** How to cut a line over time: the reader's choice, else one that suits the length of the period. */
  by: ReportPeriod
  /** The time zone the days are counted in. Pass the same one to the query. */
  timeZone: string
  compare: 'before' | 'year-before' | 'none'
  /** The stretch to compare against, or null with `compare: 'none'`. */
  before: ReportSpan | null
  /** The report's own filters by key: text, an id, the chosen values of a `many` choice, on or off for a toggle. One the reader left empty is absent. */
  filters: Record<string, string | string[] | boolean>
}

const DAY_MS = 86400000
const utc = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d))
const addDays = (day: Date, n: number) => utc(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate() + n)
const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / DAY_MS)
const dayText = (day: Date) => labelOf(day, 'day')
const quarterStart = (day: Date) => utc(day.getUTCFullYear(), Math.floor(day.getUTCMonth() / 3) * 3, 1)
/** The same day a number of months away, held to the end of a shorter month (31 March less one month is 28 February). */
const addMonths = (day: Date, n: number) => {
  const first = utc(day.getUTCFullYear(), day.getUTCMonth() + n, 1)
  const last = utc(first.getUTCFullYear(), first.getUTCMonth() + 1, 0).getUTCDate()
  return utc(first.getUTCFullYear(), first.getUTCMonth(), Math.min(day.getUTCDate(), last))
}

/** The moment a calendar day starts in a time zone, as an ISO time. */
function startOfDayIn(day: Date, timeZone: string): string {
  const wall = day.getTime()
  const offsetAt = (at: number) => {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at))
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value)
    return Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'), get('second')) - at
  }
  let at = wall - offsetAt(wall)
  at = wall - offsetAt(at) // again, for a day the clocks change on
  return new Date(at).toISOString()
}

const spanOf = (from: Date, to: Date, timeZone: string): ReportSpan => ({
  from: dayText(from),
  to: dayText(to),
  range: { gte: startOfDayIn(from, timeZone), lt: startOfDayIn(addDays(to, 1), timeZone) },
})

/** The first and last day of a named period, counted from `today`. */
function namedPeriod(name: ReportPeriodName, today: Date): [Date, Date] {
  const y = today.getUTCFullYear()
  const m = today.getUTCMonth()
  switch (name) {
    case 'today': return [today, today]
    case 'yesterday': return [addDays(today, -1), addDays(today, -1)]
    case 'last-7-days': return [addDays(today, -6), today]
    case 'last-30-days': return [addDays(today, -29), today]
    case 'last-90-days': return [addDays(today, -89), today]
    case 'this-week': return [startOf(today, 'week'), today]
    case 'last-week': { const start = addDays(startOf(today, 'week'), -7); return [start, addDays(start, 6)] }
    case 'this-month': return [utc(y, m, 1), today]
    case 'last-month': return [utc(y, m - 1, 1), utc(y, m, 0)]
    case 'this-quarter': return [quarterStart(today), today]
    case 'last-quarter': { const start = addMonths(quarterStart(today), -3); return [start, addDays(addMonths(start, 3), -1)] }
    case 'this-year': return [utc(y, 0, 1), today]
    case 'last-year': return [utc(y - 1, 0, 1), utc(y - 1, 11, 31)]
    case 'last-12-months': return [utc(y, m - 11, 1), today]
  }
}

/** The stretch just before, of the same kind: the whole month before last month, the same days of the month before for this month so far. */
function periodBefore(period: ReportPeriodName | 'custom', from: Date, to: Date): [Date, Date] {
  const length = daysBetween(from, to)
  const months = period === 'this-month' || period === 'last-month' ? 1
    : period === 'this-quarter' || period === 'last-quarter' ? 3
    : period === 'this-year' || period === 'last-year' || period === 'last-12-months' ? 12 : 0
  if (period === 'last-month' || period === 'last-quarter' || period === 'last-year') {
    const start = addMonths(from, -months)
    return [start, addDays(from, -1)]
  }
  if (months) {
    const start = addMonths(from, -months)
    const end = addDays(start, length)
    const last = addDays(from, -1)
    return [start, end.getTime() > last.getTime() ? last : end]
  }
  if (period === 'this-week' || period === 'last-week') return [addDays(from, -7), addDays(to, -7)]
  return [addDays(from, -(length + 1)), addDays(from, -1)]
}

const CUTS: ReportPeriod[] = ['day', 'week', 'month', 'year']
/** Names the platform uses on a report's address: a filter cannot take one. */
const RESERVED = new Set(['period', 'from', 'to', 'compare', 'by', 'timeZone', 'app', 'report', 'path', 'collectionId', 'appId', 'lang', 'contentLang', 'chrome', 'isAdmin', 'returnUrl'])
const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.trim()) && !Number.isNaN(calendarDay(v).getTime())

/** The params a page was opened with: the hash's query first (`#/reports/claims?period=…`), then the address's own. */
function paramsHere(): Record<string, string> {
  const out: Record<string, string> = {}
  try {
    if (typeof window === 'undefined' || !window.location) return out
    const hash = window.location.hash || ''
    const q = hash.indexOf('?')
    for (const source of [window.location.search || '', q >= 0 ? hash.slice(q + 1) : '']) new URLSearchParams(source).forEach((v, k) => { out[k] = v })
  } catch { /* no address to read */ }
  return out
}

/**
 * What the reader chose for this report, worked out: the days it covers, how to cut a line, what to
 * compare against, and the report's own filters. Give it the `responds` block the report declares in
 * its manifest and the params it was opened with; with no `params` it reads the page's own address.
 *
 * Every report works out "this month" here, so no two reports disagree. Days are counted in
 * `timeZone` (the `timeZone` param, else this option, else the reader's own); pass the same zone to
 * the query. A param the report does not declare is ignored, and so is a value it does not offer.
 *
 * @example
 * ```typescript
 * const c = reports.conditions({ responds: view.responds, params: Object.fromEntries(searchParams) })
 * const answer = await orders.admin.query({ collectionId, timeZone: c.timeZone,
 *   where: { paidAt: c.range, ...(c.filters.productId ? { productId: c.filters.productId } : {}) },
 *   groupBy: [{ field: 'paidAt', by: c.by }], aggregates: { sales: { sum: 'total' } } })
 * const line = reports.fillPeriods(answer.groups, { field: 'paidAt', by: c.by, from: c.from, to: c.to, timeZone: c.timeZone })
 * ```
 */
export function conditions(opts: {
  responds?: ReportResponds | null
  params?: Record<string, string | undefined | null> | URLSearchParams
  timeZone?: string
  now?: ReportDate
} = {}): ReportConditions {
  const responds = opts.responds || {}
  const given: Record<string, string> = {}
  if (opts.params && typeof (opts.params as URLSearchParams).forEach === 'function' && typeof (opts.params as URLSearchParams).get === 'function') {
    (opts.params as URLSearchParams).forEach((v, k) => { given[k] = v })
  } else if (opts.params) {
    for (const [k, v] of Object.entries(opts.params as Record<string, unknown>)) if (typeof v === 'string') given[k] = v
  } else Object.assign(given, paramsHere())

  let timeZone = given.timeZone || opts.timeZone || ''
  try {
    if (!timeZone) timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    new Intl.DateTimeFormat('en-CA', { timeZone })
  } catch { timeZone = 'UTC' }
  const today = calendarDay(opts.now ?? new Date(), timeZone)

  // The period: the reader's own dates, else a named one, else the one the report opens on.
  const opensOn = (typeof responds.period === 'object' && responds.period?.default) || 'last-30-days'
  let period: ReportPeriodName | 'custom' = REPORT_PERIODS.includes(given.period as ReportPeriodName) ? (given.period as ReportPeriodName) : REPORT_PERIODS.includes(opensOn) ? opensOn : 'last-30-days'
  let from: Date
  let to: Date
  if (isDay(given.from) && isDay(given.to) && !REPORT_PERIODS.includes(given.period as ReportPeriodName)) {
    period = 'custom'
    from = calendarDay(given.from)
    to = calendarDay(given.to)
    if (from.getTime() > to.getTime()) [from, to] = [to, from]
  } else [from, to] = namedPeriod(period as ReportPeriodName, today)

  // The cut: the reader's, if the report offers it; else the one that suits the length, or the nearest offered.
  const offered = (Array.isArray(responds.by) ? responds.by : []).filter((b) => CUTS.includes(b))
  const length = daysBetween(from, to) + 1
  const suits: ReportPeriod = length <= 31 ? 'day' : length <= 183 ? 'week' : length <= 1100 ? 'month' : 'year'
  let by: ReportPeriod = suits
  if (offered.length) {
    if (offered.includes(given.by as ReportPeriod)) by = given.by as ReportPeriod
    else if (!offered.includes(suits)) {
      const at = CUTS.indexOf(suits)
      by = [...offered].sort((a, b) => Math.abs(CUTS.indexOf(a) - at) - Math.abs(CUTS.indexOf(b) - at) || CUTS.indexOf(b) - CUTS.indexOf(a))[0]
    }
  } else if (CUTS.includes(given.by as ReportPeriod)) by = given.by as ReportPeriod

  const compare: ReportConditions['compare'] = responds.compare && (given.compare === 'before' || given.compare === 'year-before') ? given.compare : 'none'
  let before: ReportSpan | null = null
  if (compare === 'year-before') before = spanOf(addMonths(from, -12), addMonths(to, -12), timeZone)
  else if (compare === 'before') { const [bf, bt] = periodBefore(period, from, to); before = spanOf(bf, bt, timeZone) }

  const filters: ReportConditions['filters'] = {}
  for (const f of Array.isArray(responds.filters) ? responds.filters : []) {
    if (!f || typeof f.key !== 'string' || RESERVED.has(f.key)) continue
    const raw = (given[f.key] ?? f.default ?? '').trim()
    if (!raw) continue
    if (f.kind === 'toggle') { if (raw === 'true' || raw === '1') filters[f.key] = true }
    else if (f.kind === 'choice') {
      const allowed = new Set((f.options || []).map((o) => o.value))
      const chosen = (f.many ? raw.split(',') : [raw]).map((v) => v.trim()).filter((v) => allowed.has(v))
      if (chosen.length) filters[f.key] = f.many ? chosen : chosen[0]
    } else filters[f.key] = raw.slice(0, 200)
  }

  return { period, ...spanOf(from, to, timeZone), by, timeZone, compare, before, filters }
}
