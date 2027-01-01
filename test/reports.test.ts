import { test } from 'node:test'
import assert from 'node:assert/strict'
import { periods, fillPeriods, againstBefore, change, toCsv, conditions, REPORT_PERIODS } from '../src/reports'

// The report helpers are pure: they shape what a grouped standard query returned.

test('periods are written the way a grouped query returns them', () => {
  assert.deepEqual(periods({ from: '2026-11-15', to: '2027-01-10', by: 'month' }), ['2026-11', '2026-12', '2027-01'])
  assert.deepEqual(periods({ from: '2026-12-30', to: '2027-01-02', by: 'day' }), ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'])
  assert.deepEqual(periods({ from: '2025-06-01', to: '2027-02-01', by: 'year' }), ['2025', '2026', '2027'])
  // A week is named by its Monday: 30 December 2026 is a Wednesday.
  assert.deepEqual(periods({ from: '2026-12-30', to: '2027-01-12', by: 'week' }), ['2026-12-28', '2027-01-04', '2027-01-11'])
  assert.deepEqual(periods({ from: '2026-12', to: '2027-02', by: 'month' }), ['2026-12', '2027-01', '2027-02'])
  assert.deepEqual(periods({ from: '2027-01-10', to: '2026-12-01', by: 'month' }), [])
})

test('a moment is read in the time zone the query was asked in', () => {
  // 23:30 UTC on 31 December is already 1 January in Auckland, and still 31 December in London.
  const at = '2026-12-31T23:30:00Z'
  assert.deepEqual(periods({ from: at, to: at, by: 'day', timeZone: 'Pacific/Auckland' }), ['2027-01-01'])
  assert.deepEqual(periods({ from: at, to: at, by: 'day', timeZone: 'Europe/London' }), ['2026-12-31'])
  assert.deepEqual(periods({ from: at, to: at, by: 'month' }), ['2026-12'])
  assert.throws(() => periods({ from: 'not a date', to: '2026-12-01', by: 'day' }), /is not a date/)
})

test('a quiet month is put back with zeros, in order', () => {
  const groups = [{ paidAt: '2026-12', orders: 3, sales: 9000 }, { paidAt: '2026-10', orders: 1, sales: 1200 }]
  assert.deepEqual(fillPeriods(groups, { field: 'paidAt', by: 'month', from: '2026-09-10', to: '2026-12-30' }), [
    { orders: 0, sales: 0, paidAt: '2026-09' },
    { paidAt: '2026-10', orders: 1, sales: 1200 },
    { orders: 0, sales: 0, paidAt: '2026-11' },
    { paidAt: '2026-12', orders: 3, sales: 9000 },
  ])
  // Nothing came back at all: the caller says what an empty period holds.
  assert.deepEqual(fillPeriods([], { field: 'createdAt', by: 'year', from: '2026', to: '2027', zero: { n: 0 } }), [{ n: 0, createdAt: '2026' }, { n: 0, createdAt: '2027' }])
  // The empty group (rows with no date) is not a period: it is left out of the line.
  assert.deepEqual(fillPeriods([{ d: null, n: 4 }, { d: '2026-12-01', n: 2 }], { field: 'd', by: 'day', from: '2026-12-01', to: '2026-12-02' }), [{ d: '2026-12-01', n: 2 }, { n: 0, d: '2026-12-02' }])
})

test('one total, now and for the same length of time before', () => {
  assert.deepEqual(againstBefore({ name: 'added', total: { count: true }, field: 'createdAt', span: '30 days' }), {
    added: { count: true, where: { createdAt: { gte: '-30 days' } } },
    addedBefore: { count: true, where: { createdAt: { gte: '-60 days', lt: '-30 days' } } },
  })
  // The total's own filter is kept, alongside the dates.
  assert.deepEqual(againstBefore({ name: 'sales', total: { sum: 'total', where: { status: 'paid' } }, field: 'paidAt', span: '12 Months' }), {
    sales: { sum: 'total', where: { and: [{ status: 'paid' }, { paidAt: { gte: '-12 months' } }] } },
    salesBefore: { sum: 'total', where: { and: [{ status: 'paid' }, { paidAt: { gte: '-24 months', lt: '-12 months' } }] } },
  })
  assert.throws(() => againstBefore({ name: 'x', total: { count: true }, field: 'createdAt', span: 'a while' }), /is not a length of time/)
})

test('how a number moved', () => {
  assert.deepEqual(change({ now: 37, before: 41 }), { difference: -4, percent: -9.8 })
  assert.deepEqual(change({ now: 150, before: 100 }), { difference: 50, percent: 50 })
  assert.deepEqual(change({ now: 5, before: 0 }), { difference: 5, percent: null })
  assert.deepEqual(change({ now: null, before: 10 }), { difference: null, percent: null })
})

test('a spreadsheet file that is safe to open', () => {
  const rows = [
    { productId: 'kettle', units: 12, 'data.status': 'done', product: { name: 'Dualit "Classic" Kettle' }, note: '=HYPERLINK("http://bad.example","click")' },
    { productId: 'toaster', units: -3, 'data.status': 'open', product: null, note: 'two\nlines, and a comma' },
  ]
  assert.equal(
    toCsv(rows, { columns: [{ key: 'product.name', label: 'Product' }, 'units', 'data.status', { key: 'note', label: 'Note' }, { key: 'units', label: 'Doubled', value: (r) => (r.units as number) * 2 }] }),
    [
      'Product,units,data.status,Note,Doubled',
      '"Dualit ""Classic"" Kettle",12,done,"\'=HYPERLINK(""http://bad.example"",""click"")",24',
      ',-3,open,"two\nlines, and a comma",-6',
    ].join('\r\n'),
  )
  // A phone number and a negative amount are left as they are; text that starts like a formula is not.
  assert.equal(toCsv([{ a: '+44 7700 900123', b: '-12.50', c: '-SUM(A1)', d: '@handle', e: new Date('2026-12-30T10:00:00Z'), f: { x: 1 } }]),
    'a,b,c,d,e,f\r\n+44 7700 900123,-12.50,\'-SUM(A1),\'@handle,2026-12-30T10:00:00.000Z,"{""x"":1}"')
  assert.equal(toCsv([]), '')
})

// What the reader chose (docs/reports.md, "Respond to what the reader chooses"). 30 December 2026 is a Wednesday.
const NOW = '2026-12-30T12:00:00Z'
const LONDON = 'Europe/London'
const at = (params: Record<string, string>, responds: any = { period: true, compare: true }) => conditions({ responds, params, timeZone: LONDON, now: NOW })

test('a report opens on its own period, and every named period means one thing', () => {
  const opened = at({})
  assert.equal(opened.period, 'last-30-days')
  assert.deepEqual([opened.from, opened.to, opened.by, opened.timeZone], ['2026-12-01', '2026-12-30', 'day', LONDON])
  assert.deepEqual(opened.range, { gte: '2026-12-01T00:00:00.000Z', lt: '2026-12-31T00:00:00.000Z' })
  assert.equal(opened.compare, 'none')
  assert.equal(opened.before, null)
  assert.equal(at({}, { period: { default: 'this-year' } }).period, 'this-year')

  const span = (period: string) => { const c = at({ period }); return [c.from, c.to] }
  assert.deepEqual(span('today'), ['2026-12-30', '2026-12-30'])
  assert.deepEqual(span('yesterday'), ['2026-12-29', '2026-12-29'])
  assert.deepEqual(span('last-7-days'), ['2026-12-24', '2026-12-30'])
  assert.deepEqual(span('last-90-days'), ['2026-10-02', '2026-12-30'])
  assert.deepEqual(span('this-week'), ['2026-12-28', '2026-12-30'])
  assert.deepEqual(span('last-week'), ['2026-12-21', '2026-12-27'])
  assert.deepEqual(span('this-month'), ['2026-12-01', '2026-12-30'])
  assert.deepEqual(span('last-month'), ['2026-11-01', '2026-11-30'])
  assert.deepEqual(span('this-quarter'), ['2026-10-01', '2026-12-30'])
  assert.deepEqual(span('last-quarter'), ['2026-07-01', '2026-09-30'])
  assert.deepEqual(span('this-year'), ['2026-01-01', '2026-12-30'])
  assert.deepEqual(span('last-year'), ['2025-01-01', '2025-12-31'])
  assert.deepEqual(span('last-12-months'), ['2026-01-01', '2026-12-30'])
  assert.equal(REPORT_PERIODS.length, 14)
  for (const p of REPORT_PERIODS) assert.equal(at({ period: p }).period, p)
  // A name nobody offers opens the report as it would open anyway.
  assert.equal(at({ period: 'next-century' }).period, 'last-30-days')
})

test("the reader's own dates, either way round", () => {
  const c = at({ period: 'custom', from: '2026-03-10', to: '2026-03-01', compare: 'before' })
  assert.deepEqual([c.period, c.from, c.to], ['custom', '2026-03-01', '2026-03-10'])
  assert.deepEqual([c.before?.from, c.before?.to], ['2026-02-19', '2026-02-28'])
  // A named period wins over stray dates; dates that are not dates are ignored.
  assert.equal(at({ period: 'today', from: '2026-03-01', to: '2026-03-10' }).period, 'today')
  assert.equal(at({ from: 'soon', to: '2026-03-10' }).period, 'last-30-days')
})

test('against the period before: the same kind of stretch, not just the same number of days', () => {
  const before = (params: Record<string, string>) => { const c = at(params); return c.before && [c.before.from, c.before.to] }
  assert.deepEqual(before({ period: 'last-30-days', compare: 'before' }), ['2026-11-01', '2026-11-30'])
  assert.deepEqual(before({ period: 'this-month', compare: 'before' }), ['2026-11-01', '2026-11-30'], 'this month so far, against the same days of last month')
  assert.deepEqual(before({ period: 'last-month', compare: 'before' }), ['2026-10-01', '2026-10-31'], 'a whole month against the whole month before')
  assert.deepEqual(before({ period: 'last-quarter', compare: 'before' }), ['2026-04-01', '2026-06-30'])
  assert.deepEqual(before({ period: 'this-week', compare: 'before' }), ['2026-12-21', '2026-12-23'])
  assert.deepEqual(before({ period: 'this-year', compare: 'year-before' }), ['2025-01-01', '2025-12-30'])
  assert.deepEqual(before({ period: 'custom', from: '2028-02-29', to: '2028-02-29', compare: 'year-before' }), ['2027-02-28', '2027-02-28'])
  // 31 March so far, against February: held to the end of the shorter month.
  const march = conditions({ responds: { period: true, compare: true }, params: { period: 'this-month', compare: 'before' }, timeZone: LONDON, now: '2026-03-31T12:00:00Z' })
  assert.deepEqual([march.before?.from, march.before?.to], ['2026-02-01', '2026-02-28'])
  // A report that does not say it compares is never asked to.
  assert.equal(at({ compare: 'before' }, { period: true }).compare, 'none')
})

test('days start at midnight where the reader is, on a day the clocks change too', () => {
  const ny = conditions({ responds: { period: true }, params: { period: 'today' }, timeZone: 'America/New_York', now: '2026-07-01T02:00:00Z' })
  assert.deepEqual([ny.from, ny.range.gte, ny.range.lt], ['2026-06-30', '2026-06-30T04:00:00.000Z', '2026-07-01T04:00:00.000Z'])
  const spring = conditions({ responds: { period: true }, params: { period: 'today' }, timeZone: LONDON, now: '2026-03-29T12:00:00Z' })
  assert.deepEqual(spring.range, { gte: '2026-03-29T00:00:00.000Z', lt: '2026-03-29T23:00:00.000Z' }, 'a 23 hour day')
  // The zone on the address wins (a night run passes the business's); one nobody knows falls back to UTC.
  assert.equal(conditions({ responds: { period: true }, params: { timeZone: 'Asia/Tokyo' }, timeZone: LONDON, now: NOW }).timeZone, 'Asia/Tokyo')
  assert.equal(conditions({ responds: { period: true }, params: { timeZone: 'Mars/Olympus' }, now: NOW }).timeZone, 'UTC')
})

test('the cut suits the length of the period, within what the report offers', () => {
  assert.equal(at({ period: 'last-90-days' }).by, 'week')
  assert.equal(at({ period: 'this-year' }).by, 'month')
  assert.equal(at({ period: 'last-30-days', by: 'month' }).by, 'month', "no list declared: the reader's cut is taken")
  const offers = { period: true, by: ['week', 'month'] }
  assert.equal(at({ period: 'last-30-days' }, offers).by, 'week', 'days suit it, weeks are the nearest offered')
  assert.equal(at({ period: 'last-30-days', by: 'month' }, offers).by, 'month')
  assert.equal(at({ period: 'last-30-days', by: 'day' }, offers).by, 'week', 'a cut the report does not offer is not taken')
  assert.equal(at({ by: 'fortnight' }).by, 'day')
})

test("the report's own filters: only what it declares, only what it offers", () => {
  const responds = {
    period: true,
    filters: [
      { key: 'productId', kind: 'product', label: 'Product' },
      { key: 'status', kind: 'choice', label: 'Status', many: true, options: [{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }] },
      { key: 'sort', kind: 'choice', label: 'Order by', default: 'newest', options: [{ value: 'newest', label: 'Newest' }, { value: 'cost', label: 'Highest cost' }] },
      { key: 'overdue', kind: 'toggle', label: 'Overdue only' },
      { key: 'q', kind: 'text', label: 'Search' },
      { key: 'period', kind: 'text', label: 'A name the platform uses' },
    ],
  }
  assert.deepEqual(at({}, responds).filters, { sort: 'newest' }, 'a default stands until the reader chooses')
  assert.deepEqual(
    at({ productId: 'kettle', status: 'open, lost ,closed', sort: 'cost', overdue: 'true', q: '  dualit  ', colour: 'red', period: 'today' }, responds).filters,
    { productId: 'kettle', status: ['open', 'closed'], sort: 'cost', overdue: true, q: 'dualit' },
  )
  assert.deepEqual(at({ sort: '', overdue: 'no', status: 'lost' }, responds).filters, {}, 'sent empty, the reader chose nothing: no falling back to the default')
  assert.deepEqual(at({ sort: 'sideways' }, responds).filters, {}, 'a value it does not offer is not taken')
  // The same from a URLSearchParams, as a router gives it.
  assert.deepEqual(conditions({ responds: responds as any, params: new URLSearchParams('productId=kettle&period=last-month'), timeZone: LONDON, now: NOW }).filters, { productId: 'kettle', sort: 'newest' })
  // Nothing declared, nothing read: no address in a test run, so it opens as any report would.
  assert.deepEqual(conditions({ now: NOW, timeZone: LONDON }).filters, {})
})
