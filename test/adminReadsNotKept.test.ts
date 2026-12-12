import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache, invalidateCache, getHttpCacheDiagnostics, requestWithOptions } from '../src/http'
import { products } from '../src/api/products'
import { proofs } from '../src/api/proof'

// Admin reads are never kept. An admin screen is where records change (another app in another frame, the
// assistant, another person), so a kept answer shows old data and read-change-save code writes it back.
// Public reads keep their cache, and identical admin GETs asked at the same moment still share one call.

describe('admin reads are not kept', () => {
  const realFetch = globalThis.fetch
  let name = 'Bed'
  let calls: string[] = []
  let release: (() => void) | null = null
  let hold = false

  beforeEach(() => {
    name = 'Bed'; calls = []; release = null; hold = false
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: true })
    invalidateCache()
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push(`${init.method || 'GET'} ${String(url).replace('https://api.test/api/v1', '')}`)
      const answer = name // what the server holds when the call arrives
      if (hold) await new Promise<void>((r) => { release = r })
      return new Response(JSON.stringify({ id: 'bed', name: answer }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch; invalidateCache() })

  test('an admin product read sees a change made behind the SDK\'s back', async () => {
    assert.equal((await products.admin.get('bed', { collectionId: 'c1' })).name, 'Bed')
    name = 'Bed (renamed elsewhere)' // another app, another person, the assistant
    assert.equal((await products.admin.get('bed', { collectionId: 'c1' })).name, 'Bed (renamed elsewhere)')
    assert.equal(calls.length, 2)
    assert.deepEqual(getHttpCacheDiagnostics().keys, [], 'nothing about the admin read stays in memory')
  })

  test('an admin proof read is not kept either', async () => {
    await proofs.admin.get('p1', { collectionId: 'c1', productId: 'bed' })
    name = 'changed'
    assert.equal(((await proofs.admin.get('p1', { collectionId: 'c1', productId: 'bed' })) as any).name, 'changed')
  })

  test('a public product read is still kept', async () => {
    assert.equal((await products.get('bed', { collectionId: 'c1' })).name, 'Bed')
    name = 'Bed (renamed elsewhere)'
    assert.equal((await products.get('bed', { collectionId: 'c1' })).name, 'Bed')
    assert.equal(calls.length, 1)
  })

  test('five identical admin GETs at once make one network call, and the next one asks again', async () => {
    hold = true
    const five = [1, 2, 3, 4, 5].map(() => products.admin.get('bed', { collectionId: 'c1' }))
    await new Promise((r) => setTimeout(r, 5))
    assert.equal(calls.length, 1)
    release!()
    assert.deepEqual((await Promise.all(five)).map((p) => p.name), ['Bed', 'Bed', 'Bed', 'Bed', 'Bed'])
    hold = false
    name = 'Bed 2'
    assert.equal((await products.admin.get('bed', { collectionId: 'c1' })).name, 'Bed 2')
    assert.equal(calls.length, 2)
  })

  test('requestWithOptions follows the same rule', async () => {
    const admin = '/admin/collection/c1/products/bed'
    const pub = '/public/collection/c1/products/bed'
    await requestWithOptions(admin, { method: 'GET' })
    await requestWithOptions(pub, { method: 'GET' })
    name = 'changed'
    assert.equal((await requestWithOptions<any>(admin, { method: 'GET' })).name, 'changed')
    assert.equal((await requestWithOptions<any>(pub, { method: 'GET' })).name, 'Bed')
  })
})
