import { test } from 'node:test'
import assert from 'node:assert/strict'
import { periods, fillPeriods, againstBefore, change, toCsv } from '../src/reports'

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
