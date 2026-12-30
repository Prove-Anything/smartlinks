// src/reports.ts
//
// Small helpers for building a report on the standard query (docs/reports.md). The server does the
// counting; these are the few things every report page then needs and every app used to write for
// itself: a line with no gaps in it, "against the period before", and a spreadsheet file that is safe to
// open. All pure: no calls, no DOM.

import type { QueryAggregate, QueryWhere } from './types/query'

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
