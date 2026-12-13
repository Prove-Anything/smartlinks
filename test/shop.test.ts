import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { shop } from '../src/api/shop'

// shop.*: each call goes to the route prove serves (server/api/public/collection/shop.js and
// server/api/admin/collectionAdmin/shop.js), with the method and body the server expects.

describe('shop', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const path = () => last().url.replace('https://api.test/api/v1', '')

  test('the shop front: config, products, checkout, the thank-you page, my orders', async () => {
    await shop.config('c1')
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/config'])

    await shop.products('c1', { productIds: ['soap', 'ebook'] })
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/products?productIds=soap%2Cebook'])
    await shop.products('c1')
    assert.equal(path(), '/public/collection/c1/shop/products')

    const input = { lines: [{ productId: 'soap', quantity: 2 }], shippingRateId: 'std', acceptances: { digitalImmediate: true } }
    await shop.checkout('c1', input)
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/checkout', input])

    await shop.orderBySession('c1', 'cs_test_1')
    assert.equal(path(), '/public/collection/c1/shop/orders/by-session/cs_test_1')

    await shop.myOrders('c1', { limit: 10 })
    assert.equal(path(), '/public/collection/c1/shop/orders/mine?limit=10')
  })

  test('the seller: settings, Stripe, prices', async () => {
    await shop.admin.settings('c1')
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/shop/settings'])
    await shop.admin.updateSettings('c1', { shipping: { rates: [{ id: 'std', label: 'Standard', amount: 395 }] } })
    assert.deepEqual([last().method, path()], ['PUT', '/admin/collection/c1/shop/settings'])

    await shop.admin.connect('c1', { returnUrl: 'https://x/done', refreshUrl: 'https://x/again' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/connect', { returnUrl: 'https://x/done', refreshUrl: 'https://x/again' }])
    await shop.admin.connectStatus('c1')
    assert.equal(path(), '/admin/collection/c1/shop/connect/status')

    await shop.admin.listPrices('c1', { productId: 'soap', active: true })
    assert.equal(path(), '/admin/collection/c1/shop/prices?productId=soap&active=true')
    await shop.admin.setPrice('c1', { productId: 'soap', amount: 1200, trackStock: true })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/prices', { productId: 'soap', amount: 1200, trackStock: true }])
    await shop.admin.updatePrice('c1', 'p1', { amount: 1300 })
    assert.deepEqual([last().method, path(), last().body], ['PATCH', '/admin/collection/c1/shop/prices/p1', { amount: 1300 }])
    await shop.admin.removePrice('c1', 'p1')
    assert.deepEqual([last().method, path()], ['DELETE', '/admin/collection/c1/shop/prices/p1'])
  })

  test('the seller: orders, ship, refund, delivered, cancel', async () => {
    await shop.admin.listOrders('c1', { status: 'paid,fulfilled', limit: 20 })
    assert.equal(path(), '/admin/collection/c1/shop/orders?status=paid%2Cfulfilled&limit=20')
    await shop.admin.getOrder('c1', 'o1')
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1')
    await shop.admin.ship('c1', 'o1', { carrier: 'Royal Mail', trackingNumber: 'AB123' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/orders/o1/ship', { carrier: 'Royal Mail', trackingNumber: 'AB123' }])
    await shop.admin.refund('c1', 'o1', { lines: [{ itemId: 'l1', quantity: 1 }], reason: 'damaged' })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/refund'])
    await shop.admin.markDelivered('c1', 'o1', 'l2', { reference: 'TKT-9' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1/lines/l2/delivered')
    await shop.admin.cancelCheckout('c1', 'o1')
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/expire'])
  })

  test('discount codes: the basket checks a code, the checkout carries it; the seller manages codes', async () => {
    const lines = [{ productId: 'soap', quantity: 2 }]
    await shop.checkDiscount('c1', { code: 'SUMMER10', lines, shippingRateId: 'std', email: 'a@b.test' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/discount', { code: 'SUMMER10', lines, shippingRateId: 'std', email: 'a@b.test' }])
    await shop.checkout('c1', { lines, discountCode: 'SUMMER10', shippingAddress: { line1: '1 High St', city: 'Bath', postal_code: 'BA1 1AA' } })
    assert.deepEqual(last().body, { lines, discountCode: 'SUMMER10', shippingAddress: { line1: '1 High St', city: 'Bath', postal_code: 'BA1 1AA' } })

    await shop.admin.listDiscounts('c1', { active: true, search: 'sum' })
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/shop/discounts?active=true&search=sum'])
    await shop.admin.getDiscount('c1', 'd1')
    assert.equal(path(), '/admin/collection/c1/shop/discounts/d1')
    await shop.admin.createDiscount('c1', { code: 'SUMMER10', percentOff: 10, usageLimit: 100 })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/discounts', { code: 'SUMMER10', percentOff: 10, usageLimit: 100 }])
    await shop.admin.updateDiscount('c1', 'd1', { active: false })
    assert.deepEqual([last().method, path(), last().body], ['PATCH', '/admin/collection/c1/shop/discounts/d1', { active: false }])
    await shop.admin.removeDiscount('c1', 'd1')
    assert.deepEqual([last().method, path()], ['DELETE', '/admin/collection/c1/shop/discounts/d1'])
    await shop.admin.listOrders('c1', { discountCodeId: 'd1' })
    assert.equal(path(), '/admin/collection/c1/shop/orders?discountCodeId=d1')
  })

  test("a buyer's order page", async () => {
    await shop.findOrder('c1', { reference: 'AB12CD34', email: 'bo@x.test' })
    assert.deepEqual([last().method, path()], ['POST', '/public/collection/c1/shop/orders/find'])
    await shop.order('c1', 'o1', 'k.1')
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/orders/o1?key=k.1'])
    await shop.requestChange('c1', 'o1', { kind: 'return', key: 'k.1' })
    assert.deepEqual([last().method, path()], ['POST', '/public/collection/c1/shop/orders/o1/requests'])
    await shop.admin.resolveAttention('c1', 'o1', 0)
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/attention/0/resolve'])
  })

  test("a product's own page", async () => {
    await shop.product('c1', 'farm tee')
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/products/farm%20tee'])
  })

  test('order export and stock levels', async () => {
    await shop.admin.exportOrders('c1', { from: '2026-10-01', to: '2026-12-31' })
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/shop/orders/export?from=2026-10-01&to=2026-12-31&as=json'])
    await shop.admin.exportOrders('c1')
    assert.equal(path(), '/admin/collection/c1/shop/orders/export?as=json')
    await shop.admin.stockLevels('c1')
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/shop/stock'])
    await shop.admin.updateSettings('c1', { stockAlerts: { at: 5 } })
    assert.deepEqual([last().method, last().body], ['PUT', { stockAlerts: { at: 5 } }])
  })

  test('formatMoney: minor units as the person reads them', () => {
    assert.equal(shop.formatMoney(1299, 'GBP', 'en-GB'), '£12.99')
    assert.equal(shop.formatMoney(500, 'EUR', 'en-GB'), '€5.00')
    assert.equal(shop.formatMoney(100, 'NOPE'), '1.00 NOPE')
  })
})
