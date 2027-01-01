import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { companies } from '../src/api/companies'
import { contacts } from '../src/api/contact'
import { createFunctionTestContext, CapabilityError } from '../src/testing'

// companies.*: each call goes to the route prove serves (server/api/admin/collectionAdmin/companies.js,
// and contacts.js for a person's companies), with the method and body the server expects, and hands
// back the answer as it came.

describe('companies', () => {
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
  const acme = { id: 'co1', name: 'Acme Ltd', domains: ['acme.com'], assignedTo: null, tags: ['trade'], externalIds: {}, customFields: {}, notes: null, people: 3, createdAt: '2026-12-16T10:00:00.000Z', updatedAt: '2026-12-16T10:00:00.000Z', deletedAt: null }

  test('the object: create, get, update, remove', async () => {
    const made = answer({ ...acme, linked: 3 })
    assert.deepEqual(await companies.admin.create({ collectionId: 'c 1', name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] }), made)
    assert.deepEqual(call(), ['POST', '/admin/collection/c%201/companies', { name: 'Acme Ltd', domains: ['acme.com'], tags: ['trade'] }])

    answer(acme)
    assert.deepEqual(await companies.admin.get('co 1', { collectionId: 'c1' }), acme)
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/companies/co%201', undefined])
    await companies.admin.get('co1', { collectionId: 'c1', includeDeleted: true })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/companies/co1?includeDeleted=true', undefined])

    // Only the fields given are sent: the collection is in the address, never in the body.
    answer({ ...acme, assignedTo: 'u1', linked: 0 })
    const saved = await companies.admin.update('co1', { collectionId: 'c1', assignedTo: 'u1', customFields: { sector: 'Retail', old: null } })
    assert.equal(saved.assignedTo, 'u1')
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/companies/co1', { assignedTo: 'u1', customFields: { sector: 'Retail', old: null } }])

    const gone = answer({ id: 'co1', deleted: true })
    assert.deepEqual(await companies.admin.remove('co1', { collectionId: 'c1' }), gone)
    assert.deepEqual(call(), ['DELETE', '/admin/collection/c1/companies/co1', undefined])
  })

  test('the list pages with limit and cursor, and its filters go in the address', async () => {
    const page = answer({ items: [acme], nextCursor: 'NEXT' })
    assert.deepEqual(await companies.admin.list({ collectionId: 'c1', q: 'acme', tag: 'trade', assignedTo: 'u1', limit: 20, cursor: 'CUR' }), page)
    const url = new URL(last().url)
    assert.equal(last().method, 'GET')
    assert.equal(url.pathname, '/api/v1/admin/collection/c1/companies')
    assert.deepEqual(Object.fromEntries(url.searchParams), { q: 'acme', tag: 'trade', assignedTo: 'u1', limit: '20', cursor: 'CUR' })

    // "Whose address is this?": the domain filter takes a domain or a whole address.
    await companies.admin.list({ collectionId: 'c1', domain: 'jo@acme.com' })
    assert.deepEqual(Object.fromEntries(new URL(last().url).searchParams), { domain: 'jo@acme.com' })

    await companies.admin.list({ collectionId: 'c1' })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/companies', undefined])
  })

  test('merge keeps the company named first and sends the other in the body', async () => {
    const out = answer({ companyId: 'keep', mergedFrom: 'other', moved: { domains: 1, people: 4 }, company: { ...acme, id: 'keep' } })
    assert.deepEqual(await companies.admin.merge('keep', { collectionId: 'c1', fromCompanyId: 'other' }), out)
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/companies/keep/merge', { fromCompanyId: 'other' }])
  })

  test('the people at a company: list, add, update, remove', async () => {
    const link = { companyId: 'co1', contactId: 'ct1', role: 'Buyer', isPrimary: true, canSeeCompany: false, source: 'staff', createdAt: 'x', updatedAt: 'x', endedAt: null }
    const page = answer({ items: [{ ...link, contact: { contactId: 'ct1', name: 'Jo Bloggs', firstName: 'Jo', lastName: 'Bloggs', displayName: null, email: 'jo@acme.com', phone: null } }], nextCursor: null })
    assert.deepEqual(await companies.contacts.admin.list({ collectionId: 'c1', companyId: 'co 1', includeEnded: true, limit: 10, cursor: 'CUR' }), page)
    const url = new URL(last().url)
    assert.equal(url.pathname, '/api/v1/admin/collection/c1/companies/co%201/contacts')
    assert.deepEqual(Object.fromEntries(url.searchParams), { includeEnded: 'true', limit: '10', cursor: 'CUR' })

    answer(link)
    assert.deepEqual(await companies.contacts.admin.add('ct1', { collectionId: 'c1', companyId: 'co1', role: 'Buyer' }), link)
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/companies/co1/contacts', { contactId: 'ct1', role: 'Buyer' }])

    // The person is the thing the call is about; the company is its parent, so it is named.
    await companies.contacts.admin.update('ct 1', { collectionId: 'c1', companyId: 'co1', ended: true })
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/companies/co1/contacts/ct%201', { ended: true }])
    await companies.contacts.admin.update('ct1', { collectionId: 'c1', companyId: 'co1', isPrimary: true, role: null })
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/companies/co1/contacts/ct1', { isPrimary: true, role: null }])

    const gone = answer({ id: 'ct1', deleted: true })
    assert.deepEqual(await companies.contacts.admin.remove('ct1', { collectionId: 'c1', companyId: 'co1' }), gone)
    assert.deepEqual(call(), ['DELETE', '/admin/collection/c1/companies/co1/contacts/ct1', undefined])
  })

  test("a person's companies are read from the contact", async () => {
    const page = answer({ items: [{ companyId: 'co1', contactId: 'ct1', role: null, isPrimary: true, canSeeCompany: false, source: 'domain', createdAt: 'x', updatedAt: 'x', endedAt: null, company: { id: 'co1', name: 'Acme Ltd' } }], nextCursor: null })
    assert.deepEqual(await contacts.admin.listCompanies({ collectionId: 'c1', contactId: 'ct 1' }), page)
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/contacts/ct%201/companies', undefined])
    await contacts.admin.listCompanies({ collectionId: 'c1', contactId: 'ct1', includeEnded: true })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/contacts/ct1/companies?includeEnded=true', undefined])
  })

  test('suggestions: the groups, then the ones someone ticked', async () => {
    const groups = answer({ items: [{ key: 'domain:acme.com', kind: 'domain', domain: 'acme.com', name: 'Acme', people: 4, sample: ['Jo Bloggs'] }, { key: 'name:bobs bikes', kind: 'name', name: "Bob's Bikes", people: 2, sample: [] }], nextCursor: 'o:50' })
    assert.deepEqual(await companies.suggestions.admin.list({ collectionId: 'c1', minPeople: 3, limit: 50, cursor: 'o:0' }), groups)
    const url = new URL(last().url)
    assert.equal(url.pathname, '/api/v1/admin/collection/c1/companies/suggestions')
    assert.deepEqual(Object.fromEntries(url.searchParams), { minPeople: '3', limit: '50', cursor: 'o:0' })

    // One that can't be made says why beside the ones that were: the answer comes back as it is.
    const done = answer({ items: [{ key: 'domain:acme.com', companyId: 'co1', name: 'Acme Ltd', created: true, linked: 4 }, { key: 'name:bobs bikes', error: { code: 'NOT_FOUND', message: 'No such company' } }] })
    const items = [{ key: 'domain:acme.com', name: 'Acme Ltd' }, { key: 'name:bobs bikes', companyId: 'co9' }]
    assert.deepEqual(await companies.suggestions.admin.accept({ collectionId: 'c1', items }), done)
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/companies/suggestions/accept', { items }])
  })

  test('a call written the SDK 2 way is refused before anything is sent', async () => {
    await assert.rejects(() => (companies.admin.get as any)('c1', 'co1'))
    await assert.rejects(() => (companies.admin.list as any)('c1'))
    await assert.rejects(() => (companies.contacts.admin.remove as any)('c1', 'co1', 'ct1'))
    assert.equal(calls.length, 0)
  })
})

// ctx.sl.companies in the function test context: the same two gates as production (the capability, and
// collection authority), your stand-ins are called, anything else returns a stub echo.
describe('companies in a server function', () => {
  const def = (capabilities: string[], authority: 'collection' | 'caller' = 'collection') =>
    ({ trigger: { type: 'http' as const }, authority, capabilities })

  test('with the capability and collection authority, a stand-in is called with the arguments', async () => {
    const seen: any[] = []
    const ctx = createFunctionTestContext({
      def: def(['sl:companies:read', 'sl:companies:write']),
      sl: { companies: {
        byDomain: async (domain: string) => { seen.push(['byDomain', domain]); return { id: 'co1', name: 'Acme Ltd' } as any },
        contacts: { add: async (companyId: string, input: any) => { seen.push(['add', companyId, input]); return { companyId, ...input, source: 'app:test-app' } as any } },
      } },
    })
    const owner = await ctx.sl.companies.byDomain('acme.com')
    const link = await ctx.sl.companies.contacts.add(owner!.id, { contactId: 'ct1', role: 'Buyer' })
    assert.equal(link.source, 'app:test-app')
    assert.deepEqual(seen, [['byDomain', 'acme.com'], ['add', 'co1', { contactId: 'ct1', role: 'Buyer' }]])
  })

  test('a call with no stand-in returns a stub echo', async () => {
    const ctx = createFunctionTestContext({ def: def(['sl:companies:read']) })
    assert.deepEqual(await ctx.sl.companies.get('co1'), { __stub: true, method: 'companies.get', args: ['co1'] } as any)
    assert.deepEqual(await ctx.sl.companies.contacts.list('co1', { limit: 5 }), { __stub: true, method: 'companies.contacts.list', args: ['co1', { limit: 5 }] } as any)
  })

  test('read capability reads but does not write; no capability, nothing', async () => {
    const reader = createFunctionTestContext({ def: def(['sl:companies:read']) })
    await reader.sl.companies.list({ q: 'acme' })
    await reader.sl.companies.forContact('ct1')
    await assert.rejects(() => reader.sl.companies.create({ name: 'Acme' }), (e: any) => e instanceof CapabilityError && /sl:companies:write/.test(e.message))
    await assert.rejects(() => reader.sl.companies.contacts.update('co1', 'ct1', { ended: true }), CapabilityError)
    const none = createFunctionTestContext({ def: def([]) })
    await assert.rejects(() => none.sl.companies.get('co1'), (e: any) => e instanceof CapabilityError && /sl:companies:read/.test(e.message))
  })

  test('caller authority is refused, as in production: this is the business\'s own customer list', async () => {
    const ctx = createFunctionTestContext({ def: def(['sl:companies:read', 'sl:companies:write'], 'caller') })
    for (const go of [() => ctx.sl.companies.list(), () => ctx.sl.companies.update('co1', { name: 'X' }), () => ctx.sl.companies.contacts.remove('co1', 'ct1')]) {
      await assert.rejects(go, (e: any) => e.code === 'NEEDS_COLLECTION_AUTHORITY')
    }
  })

  test('a function cannot delete or merge companies', () => {
    const ctx = createFunctionTestContext({ def: def(['sl:companies:read', 'sl:companies:write']) })
    assert.equal((ctx.sl.companies as any).remove, undefined)
    assert.equal((ctx.sl.companies as any).merge, undefined)
    assert.deepEqual(Object.keys(ctx.sl.companies).sort(), ['byDomain', 'contacts', 'create', 'forContact', 'get', 'list', 'query', 'queryFields', 'suggestions', 'update'])
    assert.deepEqual(Object.keys(ctx.sl.companies.contacts).sort(), ['add', 'list', 'remove', 'update'])
  })
})
