import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { attestations } from '../src/api/attestations'

// Item ids repeat between products, so a call about an item says which product's (docs/attestations.md).

describe('attestations: which product\'s item', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: URL; body: any }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: new URL(String(url)), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify({ items: [], nextCursor: null, attestations: [], latest: [], summary: [] }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const item = { subjectType: 'proof', subjectId: '1', productId: 'gin' }

  test('the public reads send the product with the item', async () => {
    await attestations.list({ collectionId: 'c1', ...item })
    await attestations.latest({ collectionId: 'c1', ...item })
    await attestations.summary({ collectionId: 'c1', ...item, attestationType: 'abv' })
    assert.deepEqual(calls.map((c) => c.url.pathname.split('/c1/')[1]), ['attestations', 'attestations/latest', 'attestations/summary'])
    for (const { url } of calls) {
      assert.deepEqual([url.searchParams.get('subjectId'), url.searchParams.get('productId')], ['1', 'gin'])
    }
  })

  test('adding one sends the product in the body', async () => {
    await attestations.create({ collectionId: 'c1', ...item, attestationType: 'note' })
    await attestations.admin.create({ collectionId: 'c1', ...item, attestationType: 'note' })
    for (const { method, body } of calls) {
      assert.deepEqual([method, body.subjectId, body.productId, body.collectionId], ['POST', '1', 'gin', undefined])
    }
    assert.equal(calls.length, 2)
  })
})
