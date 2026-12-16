import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { claimSets } from '../src/api/claimSet'
import { functions } from '../src/api/functions'
import { analytics } from '../src/api/analytics'
import * as realtime from '../src/api/realtime'
import { products } from '../src/api/products'

// The calls that didn't fit "one id, one object" as they were, and what each sends now:
// a claim set's ranges (the scope joins the object), an app's function (its body has its own name),
// a tracked event (its one option sits beside it) and the listeners (one object, then the function).

describe('the last reshaped calls', () => {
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
      calls.push({ method, url: String(url), body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]
  const old = (fn: () => unknown, name: string) => assert.throws(fn, (e: any) => e.code === 'SDK_ARGUMENTS' && e.message.includes(name))

  test('claimSets.ranges: a collection or a partner, and the set, are named in the object', async () => {
    await claimSets.ranges.admin.get('r1', { collectionId: 'c1', claimSetId: '12' })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/claimSet/12/ranges/r1', undefined])
    await claimSets.ranges.admin.update('r1', { partnerId: 'p1', claimSetId: '12', stage: 'sent' })
    assert.deepEqual(call(), ['PATCH', '/admin/partner/p1/claimSet/12/ranges/r1', { stage: 'sent' }])
    // The SDK 2 shape is refused with the new one named.
    await assert.rejects(async () => (claimSets.ranges.admin.get as any)({ collectionId: 'c1' }, '12', 'r1'), (e: any) => e.code === 'SDK_ARGUMENTS' && e.message.includes('claimSets.ranges.admin.get'))
  })

  test('claimSets.ranges: toCollectionId is where the tags go, and is sent as the API names it', async () => {
    await claimSets.ranges.admin.assign('r1', { partnerId: 'p1', claimSetId: '12', toCollectionId: 'c9', productId: 'scarf', start: 1, end: 5 })
    assert.deepEqual(call(), ['POST', '/admin/partner/p1/claimSet/12/ranges/r1/assign', { collectionId: 'c9', productId: 'scarf', start: 1, end: 5 }])
    await claimSets.ranges.admin.addMember({ collectionId: 'c1', claimSetId: '12', groupId: 'g1', code: 'ABC', toCollectionId: 'c9' })
    assert.deepEqual(last().body, { code: 'ABC', collectionId: 'c9' })
    // Left out, nothing is sent for it: the claim set's own collection is not the destination.
    await claimSets.ranges.admin.assign('r1', { collectionId: 'c1', claimSetId: '12', productId: 'scarf' })
    assert.deepEqual(last().body, { productId: 'scarf' })
  })

  test('functions.call: what the function is sent is `body`; the rest says where it runs', async () => {
    await functions.call('quote', { collectionId: 'c1', appId: 'shop', body: { collectionId: 'not-mine', size: 2 } })
    assert.equal(last().method, 'POST')
    assert.match(last().url, /\/collection\/c1\/app\/shop\/functions\/quote$/)
    assert.deepEqual(last().body, { collectionId: 'not-mine', size: 2 })
    await assert.rejects(async () => (functions.call as any)('c1', 'quote', { size: 2 }), (e: any) => e.code === 'SDK_ARGUMENTS' && e.message.includes('functions.call'))
  })

  test('track: the one option sits beside the event and is never sent', async () => {
    await analytics.collection.track({ collectionId: 'c1', eventType: 'page_view', preferBeacon: false })
    assert.match(last().url, /\/public\/analytics\/collection$/)
    assert.equal('preferBeacon' in last().body, false)
    assert.equal(last().body.eventType, 'page_view')
    old(() => (analytics.collection.track as any)({ collectionId: 'c1', eventType: 'page_view' }, { preferBeacon: false }), 'analytics.collection.track')
  })

  test('listeners: one object, then the function; anything else is refused before a connection is made', () => {
    old(() => (realtime.onChange as any)({ collectionId: 'c1' }, { type: 'product' }, () => {}), 'realtime.onChange')
    old(() => (realtime.onStaffChange as any)({ collectionId: 'c1', appId: 'a' }, {}, () => {}), 'realtime.onStaffChange')
    old(() => (realtime.onMine as any)({ collectionId: 'c1' }), 'realtime.onMine')
    old(() => (realtime.channel as any)({ collectionId: 'c1', appId: 'a' }, 'draw'), 'realtime.channel')
    assert.equal(calls.length, 0)
  })

  test('products.getByClaim reads the claim by its id', async () => {
    await products.getByClaim('claim1', { collectionId: 'c1', productId: 'p1' })
    assert.deepEqual(call(), ['GET', '/public/collection/c1/products/p1/lookupClaim/claim1', undefined])
    assert.equal((products as any).publicLookupClaim, undefined)
  })
})
