import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../src/api/products'
import { app } from '../src/api/appObjects'
import { SdkArgumentsError } from '../src'
import { checkArgs } from '../src/args'

// SDK 3 takes the thing's own id first and everything else in one named object. A call still written the
// SDK 2 way (ids in a row) must fail at once with a clear message, never reach the API with ids in the
// wrong places. This is the last net under the type-check and the upgrade tool.

describe('SDK 2-shaped calls are refused with SdkArgumentsError', () => {
  test('an own-id call given its ids in a row', async () => {
    await assert.rejects(() => (products.get as any)('coll_1', 'prod_1'), (e: any) => {
      assert.ok(e instanceof SdkArgumentsError)
      assert.equal(e.code, 'SDK_ARGUMENTS')
      assert.equal(e.fn, 'products.get')
      assert.match(e.message, /products\.get was called the SDK 2 way\. In SDK 3 it is products\.get\(productId, \{ collectionId \}\)/)
      assert.match(e.message, /npx smartlinks-upgrade/)
      return true
    })
  })

  test('a call about no one thing given a parent id first', async () => {
    await assert.rejects(() => (products.list as any)('coll_1', { limit: 5 }), SdkArgumentsError)
    await assert.rejects(() => (app.records.create as any)('coll_1', 'app_1', { recordType: 'tip' }), SdkArgumentsError)
    await assert.rejects(() => (app.records.admin.list as any)('coll_1', 'app_1'), SdkArgumentsError)
  })

  test('the new shapes pass the check', () => {
    assert.doesNotThrow(() => checkArgs('products.get(productId, { collectionId })', ['prod_1', { collectionId: 'c' }], true))
    assert.doesNotThrow(() => checkArgs('products.list({ collectionId, … })', [{ collectionId: 'c' }], false))
    assert.throws(() => checkArgs('products.get(productId, { collectionId })', ['prod_1', 'c'], true), SdkArgumentsError)
    assert.throws(() => checkArgs('products.list({ collectionId, … })', [[{ collectionId: 'c' }]], false), SdkArgumentsError)
    assert.throws(() => checkArgs('products.get(productId, { collectionId })', [{ collectionId: 'c' }], true), SdkArgumentsError)
  })
})
