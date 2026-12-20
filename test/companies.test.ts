import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { companies } from '../src/api/companies'
import { contact } from '../src/api/contact'
import { memberships } from '../src/api/memberships'
import { order } from '../src/api/order'

// companies.*: each call goes to the route prove serves (server/api/admin/collectionAdmin/companies.js),
// with the method and body the server expects. The same routes answer SDK 2 and SDK 3 alike.

describe('companies', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify({ items: [], nextCursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]
  const base = '/admin/collection/c1/companies'

  test('a company: list, get, create, update, remove, merge, query', async () => {
    await companies.admin.list('c1', { q: 'acme', tag: 'trade', limit: 20, cursor: 'x' })
    assert.deepEqual(call(), ['GET', `${base}?q=acme&tag=trade&limit=20&cursor=x`, undefined])
    await companies.admin.list('c1')
    assert.deepEqual(call(), ['GET', base, undefined])
    await companies.admin.get('c1', 'co/1')
    assert.deepEqual(call(), ['GET', `${base}/co%2F1`, undefined])
    await companies.admin.get('c1', 'co1', { includeDeleted: true })
    assert.deepEqual(call(), ['GET', `${base}/co1?includeDeleted=true`, undefined])
    await companies.admin.create('c1', { name: 'Acme Ltd', domains: ['acme.com'] })
    assert.deepEqual(call(), ['POST', base, { name: 'Acme Ltd', domains: ['acme.com'] }])
    await companies.admin.update('c1', 'co1', { tags: ['trade'] })
    assert.deepEqual(call(), ['PATCH', `${base}/co1`, { tags: ['trade'] }])
    await companies.admin.remove('c1', 'co1')
    assert.deepEqual(call(), ['DELETE', `${base}/co1`, undefined])
    await companies.admin.merge('c1', 'keep', 'from')
    assert.deepEqual(call(), ['POST', `${base}/keep/merge`, { fromCompanyId: 'from' }])
    await companies.admin.query('c1', { where: { people: { gte: 5 } } } as any)
    assert.deepEqual(call(), ['POST', `${base}/query`, { where: { people: { gte: 5 } } }])
    await companies.admin.queryFields('c1')
    assert.deepEqual(call(), ['GET', `${base}/query`, undefined])
  })

  test('the people at a company, and a person\'s companies', async () => {
    await companies.contacts.admin.list('c1', 'co1', { includeEnded: true })
    assert.deepEqual(call(), ['GET', `${base}/co1/contacts?includeEnded=true`, undefined])
    await companies.contacts.admin.add('c1', 'co1', { contactId: 'p1', role: 'Buyer' })
    assert.deepEqual(call(), ['POST', `${base}/co1/contacts`, { contactId: 'p1', role: 'Buyer' }])
    await companies.contacts.admin.update('c1', 'co1', 'p1', { ended: true })
    assert.deepEqual(call(), ['PATCH', `${base}/co1/contacts/p1`, { ended: true }])
    await companies.contacts.admin.remove('c1', 'co1', 'p1')
    assert.deepEqual(call(), ['DELETE', `${base}/co1/contacts/p1`, undefined])
    await contact.listCompanies('c1', 'p1')
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/contacts/p1/companies', undefined])
    await contact.listCompanies('c1', 'p1', { includeEnded: true })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/contacts/p1/companies?includeEnded=true', undefined])
  })

  test('suggestions: list and accept', async () => {
    await companies.suggestions.admin.list('c1', { minPeople: 3 })
    assert.deepEqual(call(), ['GET', `${base}/suggestions?minPeople=3`, undefined])
    await companies.suggestions.admin.accept('c1', [{ key: 'domain:acme.com' }])
    assert.deepEqual(call(), ['POST', `${base}/suggestions/accept`, { items: [{ key: 'domain:acme.com' }] }])
  })

  test('the company on what it has done: orders and memberships', async () => {
    await order.list('c1', { companyId: 'co1' })
    assert.match(last().url, /\/admin\/collection\/c1\/orders\?.*companyId=co1/)
    await memberships.admin.list('c1', { companyId: 'co1' })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/subscriptions?companyId=co1', undefined])
    await memberships.admin.update('c1', 's1', { companyId: null })
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/memberships/subscriptions/s1', { companyId: null }])
    await memberships.admin.query('c1', { where: { companyId: { eq: 'co1' } } } as any)
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions/query', { where: { companyId: { eq: 'co1' } } }])
  })
})
