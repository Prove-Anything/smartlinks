// src/types/reportAnswer.ts
//
// A report an app hands over as figures (docs/reports.md, "A report the platform draws"): what its server
// function is given, what it answers, and ctx.sl.query, which does the counting.

import type { ReportConditions } from '../reports'
import type { QueryResult, StandardQuery } from './query'

/** What a report's function is given as `event.body`. */
export interface ReportQuestion {
  /** The report's id in the manifest: one function can answer several. */
  report: string
  /** What the reader chose, already worked out into days: as `reports.conditions` gives it to a page. */
  conditions: ReportConditions
}

/** How a number is shown. */
export interface ReportFormat {
  /** `number` unless said. `money` needs `currency`. `percent` is out of 100. */
  format?: 'number' | 'money' | 'percent' | 'date' | 'text'
  /** `GBP`, for money. */
  currency?: string
  /** The money is in minor units (1299 is 12.99), as orders keep it. */
  minor?: boolean
}

/** One number at the top. Figures that stand together share a row. */
export interface ReportFigure extends ReportFormat {
  type: 'figure'
  label: string
  value: number | string | null
  /** The same number for the stretch before: the change is worked out and shown. */
  before?: number
  /** Which way is good: colours the change. Left out, it is not coloured. */
  good?: 'up' | 'down'
  /** What it is out of (places filled of places there are). */
  of?: number
  note?: string
}

/** A line over time: up to 6 series. A `null` value is a gap; fill quiet days with 0 (`reports.fillPeriods`). */
export interface ReportLine extends ReportFormat {
  type: 'line'
  title: string
  by: 'day' | 'week' | 'month' | 'year'
  series: Array<{ name: string; points: Array<{ at: string; value: number | null }> }>
}

/** A breakdown by name, up to 40 bars, in the order given. With `of`, each bar is how full it is. */
export interface ReportBars extends ReportFormat {
  type: 'bars'
  title: string
  bars: Array<{ label: string; value: number; of?: number }>
}

export interface ReportColumn extends ReportFormat {
  key: string
  label: string
}

/** Totals in rows, up to 200: no row is about one person. It is in the email. */
export interface ReportTable {
  type: 'table'
  title: string
  columns: ReportColumn[]
  rows: Array<Record<string, number | string | boolean | null>>
  total?: Record<string, number | string | null>
}

/**
 * Rows about people or single things, up to 500. LEFT OUT of everything emailed, its PDF too: only how many
 * is said. Anything with a name, an address or a contact in it is a `list`, never a `table`.
 */
export interface ReportList {
  type: 'list'
  title: string
  columns: ReportColumn[]
  rows: Array<Record<string, number | string | boolean | null>>
  /** How many there are in all, when more than the rows given. */
  count?: number
}

/** A few words: what a number means, or what is not counted. Plain text. */
export interface ReportText {
  type: 'text'
  title?: string
  text: string
}

export type ReportPart = ReportFigure | ReportLine | ReportBars | ReportTable | ReportList | ReportText

/** What a report's function answers: up to 40 parts, drawn in this order. */
export interface ReportAnswer {
  parts: ReportPart[]
}

/** The objects a server function can query. `records`, `bookings`, `cases` and `threads` are the app's own. */
export type QueryableObject =
  | 'contacts' | 'companies' | 'products' | 'proofs' | 'orders' | 'orderItems'
  | 'subscriptions' | 'conversations' | 'records' | 'bookings' | 'cases' | 'threads'

export type ServerFunctionQueries = Record<QueryableObject, (body?: StandardQuery) => Promise<QueryResult>>
