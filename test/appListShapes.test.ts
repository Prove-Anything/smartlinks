import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { app } from '../src/api/appObjects'
import { assets } from '../src/api/asset'
import { attestations } from '../src/api/attestations'
import { analytics } from '../src/api/analytics'
import { appConfiguration } from '../src/api/appConfiguration'
import { adminCards } from '../src/api/adminCards'
import { ai } from '../src/api/ai'

// SDK 3 lists (API version 2027-01): the server answers { items, nextCursor, count? } and pages with
// `limit` and `cursor`. These calls send those and hand back the server's answer as it is.

describe('lists: app objects, assets, attestations, analytics events, app data, cards', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]
  let answer: any

  beforeEach(() => {
    calls = []
    answer = { items: [{ id: 'a' }], nextCursor: 'next-1', count: 7 }
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify(answer), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const path = () => last().url.replace('https://api.test/api/v1', '')

  test('records, cases and threads page with limit and cursor and return the list as it is', async () => {
    const records = await app.records.list({ collectionId: 'c1', appId: 'faq', recordType: 'tip', limit: 50, cursor: 'cur-1' })
    assert.equal(path(), '/public/collection/c1/app/faq/records?recordType=tip&limit=50&cursor=cur-1')
    assert.deepEqual(records, { items: [{ id: 'a' }], nextCursor: 'next-1', count: 7 })

    await app.records.admin.list({ collectionId: 'c1', appId: 'faq', dataFilter: { zone: 'in:a,b' }, limit: 10 })
    assert.equal(path(), '/admin/collection/c1/app/faq/records?dataFilter%5Bzone%5D=in%3Aa%2Cb&limit=10')
    // A case's three zones filter the same way, and its search names where to look.
    await app.cases.admin.list({ collectionId: 'c1', appId: 'claims', adminFilter: { coverStatus: 'in' }, ownerFilter: { name: ['Ann', 'Bo'] }, q: 'kt-5', qFields: 'ref,data.serial' })
    assert.equal(path(), '/admin/collection/c1/app/claims/cases?adminFilter%5BcoverStatus%5D=in&ownerFilter%5Bname%5D=Ann&ownerFilter%5Bname%5D=Bo&q=kt-5&qFields=ref%2Cdata.serial')

    const cases = await app.cases.admin.list({ collectionId: 'c1', appId: 'faq', status: 'open', cursor: 'cur-2' })
    assert.equal(path(), '/admin/collection/c1/app/faq/cases?status=open&cursor=cur-2')
    assert.equal(cases.items.length, 1)
    assert.equal(cases.nextCursor, 'next-1')
    assert.equal(cases.count, 7)

    const threads = await app.threads.list({ collectionId: 'c1', appId: 'faq', parentType: 'case', parentIds: ['x', 'y'], limit: 5 })
    assert.equal(path(), '/public/collection/c1/app/faq/threads?parentType=case&parentIds=x%2Cy&limit=5')
    assert.equal(threads.items[0].id, 'a')

    await app.cases.list({ collectionId: 'c1', appId: 'faq' })
    assert.equal(path(), '/public/collection/c1/app/faq/cases')

    // Every app's cases, and a case's timeline
    await app.cases.admin.listAll({ collectionId: 'c1', overdue: true, appId: 'faq', orderBy: [{ dueAt: 'asc' }] })
    assert.equal(path(), '/admin/collection/c1/cases?overdue=true&appId=faq&orderBy=dueAt%3Aasc')
    await app.cases.admin.entries('k1', { collectionId: 'c1', appId: 'faq', limit: 20 })
    assert.equal(path(), '/admin/collection/c1/app/faq/cases/k1/entries?limit=20')
    await app.cases.entries('k1', { collectionId: 'c1', appId: 'faq' })
    assert.equal(path(), '/public/collection/c1/app/faq/cases/k1/entries')
    await app.cases.admin.addEntry('k1', { collectionId: 'c1', appId: 'faq', kind: 'update', text: 'On its way' })
    assert.equal(path(), '/admin/collection/c1/app/faq/cases/k1/entries')
    assert.deepEqual(last().body, { kind: 'update', text: 'On its way' })
    // Erasing a customer from a case: what stays, and the rev it was read at
    await app.cases.admin.erase('k1', { collectionId: 'c1', appId: 'faq', keep: { admin: { outcome: 'replaced' } }, ifRev: 4 })
    assert.equal(path(), '/admin/collection/c1/app/faq/cases/k1/erase')
    assert.deepEqual(last().body, { keep: { admin: { outcome: 'replaced' } }, ifRev: 4 })
  })

  test('match, resolve-all and pickers keep their other fields beside items', async () => {
    answer = { items: [{ id: 'r1', matchedAt: 'product' }], nextCursor: null, count: 1, strategy: 'best' }
    const matched = await app.records.match({ collectionId: 'c1', appId: 'faq', target: { productId: 'p1' }, strategy: 'best' })
    assert.deepEqual([last().method, path()], ['POST', '/public/collection/c1/app/faq/records/match'])
    assert.equal(matched.items[0].matchedAt, 'product')
    assert.equal(matched.strategy, 'best')
    assert.equal(matched.nextCursor, null)

    answer = { items: [{ record: { id: 'r1' }, matchedAt: 'rule', specificity: 51 }], nextCursor: null, count: 1, context: { productId: 'p1' }, truncated: false }
    const resolved = await app.records.admin.resolveAll({ collectionId: 'c1', appId: 'faq', context: { productId: 'p1' } })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/app/faq/records/resolve-all'])
    assert.equal(resolved.items[0].record.id, 'r1')
    assert.equal(resolved.truncated, false)
    assert.deepEqual(resolved.context, { productId: 'p1' })

    answer = { items: [{ id: 'm1', label: 'Mixer', active: true, order: 1 }], nextCursor: null, count: 1, version: 'v2', mode: 'all' }
    const options = await app.options.admin.list({ collectionId: 'c1', appId: 'ops', source: 'type:machine', version: 'v1' })
    assert.equal(path(), '/admin/collection/c1/app/ops/options/type%3Amachine?version=v1')
    if (options.unchanged) assert.fail('expected the entries')
    assert.equal(options.items[0].label, 'Mixer')
    assert.equal(options.version, 'v2')

    answer = { unchanged: true, version: 'v2' }
    const same = await app.options.list({ collectionId: 'c1', appId: 'ops', source: 'type:machine', version: 'v2' })
    assert.equal(same.unchanged, true)
  })

  test('attestations page with limit and cursor; the public lists keep audience', async () => {
    answer = { items: [{ id: 'att1' }], nextCursor: 'next-2' }
    const page = await attestations.admin.list({ collectionId: 'c1', subjectType: 'container', subjectId: 'cask', limit: 50, cursor: 'cur-3' })
    assert.equal(path(), '/admin/collection/c1/attestations?subjectType=container&subjectId=cask&limit=50&cursor=cur-3')
    assert.deepEqual(page, { items: [{ id: 'att1' }], nextCursor: 'next-2' })

    answer = { items: [{ id: 'att1' }], nextCursor: null, audience: 'owner' }
    const pub = await attestations.list({ collectionId: 'c1', subjectType: 'proof', subjectId: 'pr1', moderationStatus: 'pending' })
    assert.equal(path(), '/public/collection/c1/attestations?subjectType=proof&subjectId=pr1&moderationStatus=pending')
    assert.equal(pub.audience, 'owner')
    assert.equal(pub.items.length, 1)

    const cont = await attestations.containerList({ collectionId: 'c1', containerId: 'cask', attestationType: 'temperature', limit: 10 })
    assert.equal(path(), '/public/collection/c1/containers/cask/attestations?attestationType=temperature&limit=10')
    assert.equal(cont.nextCursor, null)
  })

  test('asset lists return { items, nextCursor }', async () => {
    answer = { items: [{ id: 'as1', url: 'https://cdn.test/a.png' }], nextCursor: null }
    assert.equal((await assets.listForCollection({ collectionId: 'c1' })).items[0].id, 'as1')
    assert.equal(path(), '/public/collection/c1/asset')
    assert.equal((await assets.listForProduct({ collectionId: 'c1', productId: 'p1' })).items.length, 1)
    assert.equal(path(), '/public/collection/c1/product/p1/asset')
    assert.equal((await assets.listForProof({ collectionId: 'c1', productId: 'p1', proofId: 'pr1', appId: 'gallery' })).nextCursor, null)
    assert.equal(path(), '/public/collection/c1/product/p1/proof/pr1/asset?appId=gallery')
    const listed = await assets.list({ collectionId: 'c1', productId: 'p1', appId: 'gallery' })
    assert.equal(path(), '/public/collection/c1/product/p1/asset?appId=gallery')
    assert.deepEqual(listed, answer)
  })

  test('analytics events page in the body with limit and cursor', async () => {
    answer = { items: [{ eventType: 'page_view' }], nextCursor: 'next-3', source: 'events', sort: 'DESC' }
    const page = await analytics.admin.events({ collectionId: 'c1', source: 'events', eventType: 'page_view', limit: 100, cursor: 'cur-4' })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/analytics/events'])
    assert.deepEqual(last().body, { source: 'events', eventType: 'page_view', limit: 100, cursor: 'cur-4' })
    assert.equal(page.items[0].eventType, 'page_view')
    assert.equal(page.nextCursor, 'next-3')
    assert.equal(page.source, 'events')
  })

  test('app data items, widgets and dashboard cards are in items', async () => {
    answer = { items: [{ id: 'manual-1' }], nextCursor: null }
    const data = await appConfiguration.listData({ appId: 'docs', collectionId: 'c1', productId: 'p1' })
    assert.equal(path(), '/public/collection/c1/product/p1/app/docs/data')
    assert.equal(data.items[0].id, 'manual-1')

    answer = { items: [{ appId: 'raffle' }], nextCursor: null }
    const widgets = await appConfiguration.listWidgets({ collectionId: 'c1', force: true })
    assert.equal(path(), '/public/collection/c1/app/widgets?force=true')
    assert.equal(widgets.items[0].appId, 'raffle')

    answer = { items: [{ key: 'faq:open' }], nextCursor: null, hidden: [{ key: 'faq:old' }], layout: null }
    const cards = await adminCards.admin.list({ collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/cards')
    assert.equal(cards.items[0].key, 'faq:open')
    assert.equal(cards.hidden[0].key, 'faq:old')
    assert.equal(cards.layout, null)
  })

  test('removed in SDK 3: ai.generateContent and asset.uploadAsset', () => {
    assert.equal((ai as any).generateContent, undefined)
    assert.equal((assets as any).uploadAsset, undefined)
  })
})
