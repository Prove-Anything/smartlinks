import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { proofs } from '../src/api/proof'
import { contacts } from '../src/api/contact'
import { companies } from '../src/api/companies'
import { memberships } from '../src/api/memberships'
import { products } from '../src/api/products'
import { app } from '../src/api/appObjects'
import { orders } from '../src/api/order'
import { bookings } from '../src/api/bookings'
import { conversations } from '../src/api/conversations'

// The standard query: one body, sent as it is to each resource's query call (docs/standard-query.md).

describe('the standard query', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      const json = method === 'GET' ? { name: 'proofs', fields: {}, links: {} } : { items: [{ id: 'p1' }], nextCursor: null, count: 1 }
      return new Response(JSON.stringify(json), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  test('each resource posts the body unchanged to its own address', async () => {
    const body = { where: { userId: { isNull: false }, 'data.status': 'released' }, orderBy: [{ createdAt: 'desc' as const }], limit: 5, count: true }
    await proofs.admin.query({ ...body, collectionId: 'c 1' })
    await contacts.admin.query({ ...body, collectionId: 'c 1' })
    await products.admin.query({ ...body, collectionId: 'c 1' })
    await app.records.admin.query({ ...body, collectionId: 'c 1', appId: 'my app' })
    await app.cases.admin.query({ ...body, collectionId: 'c 1', appId: 'my app' })
    await app.threads.admin.query({ ...body, collectionId: 'c 1', appId: 'my app' })
    await bookings.admin.query({ ...body, collectionId: 'c 1', appId: 'my app' })
    await orders.admin.query({ ...body, collectionId: 'c 1' })
    await orders.items.admin.query({ ...body, collectionId: 'c 1' })
    await conversations.admin.query({ ...body, collectionId: 'c 1' })
    await companies.admin.query({ ...body, collectionId: 'c 1' })
    await memberships.admin.query({ ...body, collectionId: 'c 1' })
    assert.deepEqual(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`), [
      'POST /api/v1/admin/collection/c%201/proof/query',
      'POST /api/v1/admin/collection/c%201/contacts/query',
      'POST /api/v1/admin/collection/c%201/products/query',
      'POST /api/v1/admin/collection/c%201/app/my%20app/records/query',
      'POST /api/v1/admin/collection/c%201/app/my%20app/cases/query',
      'POST /api/v1/admin/collection/c%201/app/my%20app/threads/query',
      'POST /api/v1/admin/collection/c%201/app/my%20app/bookings/query',
      'POST /api/v1/admin/collection/c%201/orders/query',
      'POST /api/v1/admin/collection/c%201/orders/items/query',
      'POST /api/v1/admin/collection/c%201/conversations/query',
      'POST /api/v1/admin/collection/c%201/companies/query',
      'POST /api/v1/admin/collection/c%201/memberships/subscriptions/query',
    ])
    for (const c of calls) assert.deepEqual(c.body, body)
  })

  test('with no body it asks for the first page, and the answer comes back as sent', async () => {
    const out = await proofs.admin.query({ collectionId: 'c1' })
    assert.deepEqual(calls[0].body, {})
    assert.deepEqual(out, { items: [{ id: 'p1' }], nextCursor: null, count: 1 })
  })

  test("the product search has its own address and its own body", async () => {
    await products.admin.search({ collectionId: 'c1', q: 'gin' })
    await products.search({ collectionId: 'c1', q: 'gin', filter: { status: ['active'] } })
    assert.deepEqual(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`), [
      'POST /api/v1/admin/collection/c1/products/search',
      'POST /api/v1/public/collection/c1/products/search',
    ])
    assert.deepEqual(calls[0].body, { q: 'gin' })
    assert.deepEqual(calls[1].body, { q: 'gin', query: { status: ['active'] } })
  })

  test('products.admin.query refuses a call written for the search it used to be, before anything is sent', async () => {
    // `products.admin.query` was the search until 3.0.0-alpha.13. Its own words are not part of the standard query.
    for (const old of [{ q: 'gin' }, { query: { status: ['active'] } }, { includeDeleted: true }, { createdAt: { gte: '2026-01-01' } }, { page: { limit: 10 } }, { sort: [{ field: 'name' }] }]) {
      await assert.rejects(
        () => products.admin.query({ collectionId: 'c1', ...old } as any),
        (e: any) => e.name === 'SdkRenamedCallError' && e.code === 'SDK_RENAMED_CALL' && e.now === 'products.search' && /products\.search/.test(e.message) && e.message.includes('`' + Object.keys(old)[0] + '`'),
      )
    }
    assert.equal(calls.length, 0)
    // The standard query's own words pass, a field named in `where` included.
    await products.admin.query({ collectionId: 'c1', where: { createdAt: { gte: '2026-01-01' }, status: 'active' }, orderBy: [{ name: 'asc' }], limit: 20 })
    assert.equal(calls.length, 1)
  })

  test('the order search has its own address, and orders.admin.query refuses a call written for it', async () => {
    await orders.admin.search({ collectionId: 'c1', filter: { status: 'paid' }, expand: ['items'] })
    assert.deepEqual(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`), ['POST /api/v1/admin/collection/c1/orders/search'])
    assert.deepEqual(calls[0].body, { query: { status: 'paid' }, expand: ['items'] })
    calls.length = 0
    // `orders.admin.query` was the search until 3.0.0-alpha.13. Its own words are not part of the standard query.
    for (const old of [{ query: { status: 'paid' } }, { createdAt: { gte: '2026-01-01' } }, { updatedAt: { lte: '2026-02-01' } }, { includeItems: true }, { offset: 50 }]) {
      await assert.rejects(
        () => orders.admin.query({ collectionId: 'c1', ...old } as any),
        (e: any) => e.name === 'SdkRenamedCallError' && e.code === 'SDK_RENAMED_CALL' && e.now === 'orders.admin.search' && e.message.includes('`' + Object.keys(old)[0] + '`'),
      )
    }
    assert.equal(calls.length, 0)
    await orders.admin.query({ collectionId: 'c1', where: { createdAt: { gte: '2026-01-01' }, status: 'paid' }, groupBy: ['currency'], aggregates: { taken: { sum: 'total' } } })
    assert.equal(calls.length, 1)
  })

  test('contacts: an export and one action on many post the set of contacts, without the collection id', async () => {
    await contacts.admin.exportCsv({ collectionId: 'c 1', where: { company: 'Acme' }, q: 'ann', columns: ['email', { field: 'customFields.level', header: 'Level' }] })
    await contacts.admin.bulk({ collectionId: 'c 1', action: 'delete', segmentId: 's1', expected: 12 })
    assert.deepEqual(calls, [
      { method: 'POST', url: 'https://api.test/api/v1/admin/collection/c%201/contacts/export', body: { where: { company: 'Acme' }, q: 'ann', columns: ['email', { field: 'customFields.level', header: 'Level' }] } },
      { method: 'POST', url: 'https://api.test/api/v1/admin/collection/c%201/contacts/bulk', body: { action: 'delete', segmentId: 's1', expected: 12 } },
    ])
  })

  test('what a query can use is a GET on the same address', async () => {
    await proofs.admin.queryFields({ collectionId: 'c1' })
    await contacts.admin.queryFields({ collectionId: 'c1' })
    await products.admin.queryFields({ collectionId: 'c1' })
    await app.records.admin.queryFields({ collectionId: 'c1', appId: 'a1' })
    await app.cases.admin.queryFields({ collectionId: 'c1', appId: 'a1' })
    await app.threads.admin.queryFields({ collectionId: 'c1', appId: 'a1' })
    await bookings.admin.queryFields({ collectionId: 'c1', appId: 'a1' })
    await orders.admin.queryFields({ collectionId: 'c1' })
    await orders.items.admin.queryFields({ collectionId: 'c1' })
    await conversations.admin.queryFields({ collectionId: 'c1' })
    await companies.admin.queryFields({ collectionId: 'c1' })
    await memberships.admin.queryFields({ collectionId: 'c1' })
    assert.deepEqual(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`), [
      'GET /api/v1/admin/collection/c1/proof/query',
      'GET /api/v1/admin/collection/c1/contacts/query',
      'GET /api/v1/admin/collection/c1/products/query',
      'GET /api/v1/admin/collection/c1/app/a1/records/query',
      'GET /api/v1/admin/collection/c1/app/a1/cases/query',
      'GET /api/v1/admin/collection/c1/app/a1/threads/query',
      'GET /api/v1/admin/collection/c1/app/a1/bookings/query',
      'GET /api/v1/admin/collection/c1/orders/query',
      'GET /api/v1/admin/collection/c1/orders/items/query',
      'GET /api/v1/admin/collection/c1/conversations/query',
      'GET /api/v1/admin/collection/c1/companies/query',
      'GET /api/v1/admin/collection/c1/memberships/subscriptions/query',
    ])
  })
})
