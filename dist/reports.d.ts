import type { QueryAggregate } from './types/query.js';
import type { ReportPeriodName, ReportResponds } from './types/appManifest.js';
/** The periods a date can be grouped by. */
export type ReportPeriod = 'day' | 'week' | 'month' | 'year';
/** A calendar day (`"2026-12-01"`, `"2026-12"`, `"2026"`) or a moment (a Date, an ISO time, milliseconds). */
export type ReportDate = string | number | Date;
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
export declare function periods(opts: {
    from: ReportDate;
    to: ReportDate;
    by: ReportPeriod;
    timeZone?: string;
}): string[];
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
export declare function fillPeriods<G extends Record<string, unknown>>(groups: G[], opts: {
    field: string;
    by: ReportPeriod;
    from: ReportDate;
    to: ReportDate;
    timeZone?: string;
    zero?: Record<string, unknown>;
}): G[];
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
export declare function againstBefore(opts: {
    name: string;
    total: QueryAggregate;
    field: string;
    span: string;
}): Record<string, QueryAggregate>;
/**
 * How a number moved against the one before: the difference, and the change as a percentage to one
 * decimal place. `percent` is null when there is nothing to compare with (before is 0, or either is not
 * a number): show "new", not "+∞%".
 */
export declare function change(values: {
    now: unknown;
    before: unknown;
}): {
    difference: number | null;
    percent: number | null;
};
/** One column of a spreadsheet file: a key (or a path), with the heading to give it, or a function. */
export type CsvColumn<T = Record<string, unknown>> = string | {
    key: string;
    label?: string;
    value?: (row: T) => unknown;
};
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
export declare function toCsv<T extends Record<string, unknown>>(rows: T[], opts?: {
    columns?: Array<CsvColumn<T>>;
}): string;
/** Every named period, in the order a picker shows them. */
export declare const REPORT_PERIODS: ReportPeriodName[];
/** A stretch of whole days. `range` is the same stretch as two moments, for a `where` on a date and time. */
export interface ReportSpan {
    /** The first day, `2026-12-01`. */
    from: string;
    /** The last day, included. */
    to: string;
    /** `{ gte, lt }`: from the start of `from` to the start of the day after `to`, in the report's time zone. */
    range: {
        gte: string;
        lt: string;
    };
}
/** What the reader chose for a report, worked out and ready to put in a query. */
export interface ReportConditions extends ReportSpan {
    /** The named period, or `custom` for the reader's own dates. */
    period: ReportPeriodName | 'custom';
    /** How to cut a line over time: the reader's choice, else one that suits the length of the period. */
    by: ReportPeriod;
    /** The time zone the days are counted in. Pass the same one to the query. */
    timeZone: string;
    compare: 'before' | 'year-before' | 'none';
    /** The stretch to compare against, or null with `compare: 'none'`. */
    before: ReportSpan | null;
    /** The report's own filters by key: text, an id, the chosen values of a `many` choice, on or off for a toggle. One the reader left empty is absent. */
    filters: Record<string, string | string[] | boolean>;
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
export declare function conditions(opts?: {
    responds?: ReportResponds | null;
    params?: Record<string, string | undefined | null> | URLSearchParams;
    timeZone?: string;
    now?: ReportDate;
}): ReportConditions;
