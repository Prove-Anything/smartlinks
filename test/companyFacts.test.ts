import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { orders } from '../src/api/order'
import { app } from '../src/api/appObjects'
import { bookings } from '../src/api/bookings'
import { memberships } from '../src/api/memberships'
import { companies } from '../src/api/companies'
import type { Order } from '../src/types/order'
import type { AdminAppRecord } from '../src/types/appObjects'
import type { Booking } from '../src/types/bookings'
import type { PlanSubscription } from '../src/types/memberships'

// The company on what a business does (prove: server/docs/design/companies.md, step 2). An order, a
// case, a thread, a booking, a subscription and an app record each carry `companyId`. Each call hands
// it to the route prove serves, as a filter on a list and as a value on a write, and a read gives it back.

describe('the company on orders, cases, threads, bookings, subscriptions and records', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]
  let reply: any

  beforeEach(() => {
    calls = []
    reply = { ok: true }
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const answer = (body: any) => { reply = body; return body }
  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]

  test('an order: named when made, changed or taken off, and filtered by', async () => {
    const made: Order = answer({ id: 'o1', orgId: 'org', collectionId: 'c1', status: 'pending', direction: 'sales', companyId: 'co1', itemCount: 0, metadata: {}, createdAt: 'x', updatedAt: 'x' })
    const order = await orders.admin.create({ collectionId: 'c1', items: [], companyId: 'co1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/orders', { items: [], companyId: 'co1' }])
    assert.equal(order.companyId, made.companyId)

    await orders.admin.update('o1', { collectionId: 'c1', companyId: 'co2' })
    assert.deepEqual(call(), ['PUT', '/admin/collection/c1/orders/o1', { companyId: 'co2' }])
    await orders.admin.update('o1', { collectionId: 'c1', companyId: null })
    assert.deepEqual(call(), ['PUT', '/admin/collection/c1/orders/o1', { companyId: null }])

    answer({ orders: [], limit: 100, offset: 0 })
    await orders.admin.list({ collectionId: 'c1', companyId: 'co1' })
    assert.deepEqual(call().slice(0, 2), ['GET', '/admin/collection/c1/orders?companyId=co1'])
    await orders.admin.search({ collectionId: 'c1', filter: { companyId: 'co1', status: 'pending' } })
    assert.equal(last().url, 'https://api.test/api/v1/admin/collection/c1/orders/search')
    assert.deepEqual(last().body.query, { companyId: 'co1', status: 'pending' }) // sent to the API as its word, query
  })

  test('a case, a thread and a record: staff name the company, change it and filter by it', async () => {
    const made: AdminAppRecord = answer({ id: 'r1', collectionId: 'c1', appId: 'crm', visibility: 'admin', productId: null, contactId: 'ct1', companyId: 'co1', recordType: 'deal', createdAt: 'x', updatedAt: 'x', deletedAt: null, data: { stage: 'proposal' } })
    const deal = await app.records.admin.create({ collectionId: 'c1', appId: 'crm', recordType: 'deal', contactId: 'ct1', companyId: 'co1', data: { stage: 'proposal' } })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/app/crm/records', { recordType: 'deal', contactId: 'ct1', companyId: 'co1', data: { stage: 'proposal' } }])
    assert.equal(deal.companyId, made.companyId)
    await app.records.admin.update('r1', { collectionId: 'c1', appId: 'crm', companyId: null })
    assert.deepEqual(call().slice(0, 3), [last().method, '/admin/collection/c1/app/crm/records/r1', { companyId: null }])

    await app.cases.admin.create({ collectionId: 'c1', appId: 'crm', category: 'fault', companyId: 'co1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/app/crm/cases', { category: 'fault', companyId: 'co1' }])
    await app.cases.admin.update('k1', { collectionId: 'c1', appId: 'crm', companyId: 'co2' })
    assert.deepEqual(call().slice(1), ['/admin/collection/c1/app/crm/cases/k1', { companyId: 'co2' }])
    await app.threads.admin.create({ collectionId: 'c1', appId: 'crm', title: 'Renewal', companyId: 'co1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/app/crm/threads', { title: 'Renewal', companyId: 'co1' }])
    await app.threads.admin.update('t1', { collectionId: 'c1', appId: 'crm', companyId: null })
    assert.deepEqual(call().slice(1), ['/admin/collection/c1/app/crm/threads/t1', { companyId: null }])

    answer({ data: [], pagination: { total: 0, limit: 25, offset: 0, hasMore: false } })
    for (const [list, where] of [
      [app.records.admin.list, 'records'], [app.cases.admin.list, 'cases'], [app.threads.admin.list, 'threads'],
    ] as const) {
      await list({ collectionId: 'c1', appId: 'crm', companyId: 'co1' })
      assert.deepEqual(call().slice(0, 2), ['GET', `/admin/collection/c1/app/crm/${where}?companyId=co1`])
    }
  })

  test('a booking: booked for a company, and the list for one company', async () => {
    const made: Booking = answer({ id: 'b1', collectionId: 'c1', appId: 'book', visibility: 'owner', contactId: 'ct1', companyId: 'co1', status: 'confirmed', startsAt: 'x', endsAt: 'y', quantity: 1, flags: [], data: {} })
    const booking = await bookings.admin.create({ collectionId: 'c1', appId: 'book', contactId: 'ct1', companyId: 'co1', claims: [{ slotId: 's1' }] })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/app/book/bookings', { contactId: 'ct1', companyId: 'co1', claims: [{ slotId: 's1' }] }])
    assert.equal(booking.companyId, made.companyId)
    await bookings.admin.update('b1', { collectionId: 'c1', appId: 'book', companyId: null })
    assert.deepEqual(call().slice(1), ['/admin/collection/c1/app/book/bookings/b1', { companyId: null }])
    answer({ data: [], pagination: { total: 0, limit: 25, offset: 0, hasMore: false } })
    await bookings.admin.list({ collectionId: 'c1', appId: 'book', companyId: 'co1' })
    assert.deepEqual(call().slice(0, 2), ['GET', '/admin/collection/c1/app/book/bookings?companyId=co1'])
  })

  test('a subscription: granted to a company, moved to another, listed and queried by company', async () => {
    const sub: PlanSubscription = answer({ id: 's1', collectionId: 'c1', contactId: 'ct1', companyId: 'co1', userId: null, planId: 'p1', priceId: null, source: 'manual', status: 'active', live: true, currentPeriodStart: null, currentPeriodEnd: null, endsAt: null, endedAt: null, cancelReason: null, cancelledBy: null, pendingPriceId: null, metadata: {}, createdAt: 'x', updatedAt: 'x' })
    assert.deepEqual(await memberships.admin.grant({ collectionId: 'c1', planId: 'p1', contactId: 'ct1', companyId: 'co1' }), sub)
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions', { planId: 'p1', contactId: 'ct1', companyId: 'co1' }])

    assert.deepEqual(await memberships.admin.update('s 1', { collectionId: 'c1', companyId: 'co2' }), sub)
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/memberships/subscriptions/s%201', { companyId: 'co2' }])
    await memberships.admin.update('s1', { collectionId: 'c1', companyId: null })
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/memberships/subscriptions/s1', { companyId: null }])

    answer({ items: [], total: 0 })
    await memberships.admin.list({ collectionId: 'c1', live: true, companyId: 'co1' })
    assert.deepEqual(call().slice(0, 2), ['GET', '/admin/collection/c1/memberships/subscriptions?live=true&companyId=co1'])

    const result = answer({ items: [{ companyId: 'co1', members: 3 }], nextCursor: null })
    const body = { where: { status: 'active' }, groupBy: ['companyId'], aggregates: { members: { count: true as const } } }
    assert.deepEqual(await memberships.admin.query({ collectionId: 'c 1', ...body }), result)
    assert.deepEqual(call(), ['POST', '/admin/collection/c%201/memberships/subscriptions/query', body])
    await memberships.admin.queryFields({ collectionId: 'c1' })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/subscriptions/query', undefined])
  })

  test('merging two companies says how many of these moved', async () => {
    answer({ companyId: 'co1', mergedFrom: 'co2', moved: { domains: 1, people: 2, facts: 7 }, company: { id: 'co1' } })
    const out = await companies.admin.merge('co1', { collectionId: 'c1', fromCompanyId: 'co2' })
    assert.equal(out.moved.facts, 7)
  })
})
