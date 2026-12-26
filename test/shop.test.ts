import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { shop } from '../src/api/shop'

// shop.*: each call goes to the route prove serves (server/api/public/collection/shop.js and
// server/api/admin/collectionAdmin/shop.js), with the method and body the server expects.

describe('shop', () => {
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

  // What the server answers next. A list answers { items, nextCursor, count? } (API version 2027-01).
  const answer = (body: any) => { reply = body; return body }

  const last = () => calls[calls.length - 1]
  const path = () => last().url.replace('https://api.test/api/v1', '')

  test('the shop front: config, products, checkout, the thank-you page, my orders', async () => {
    await shop.config({ collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/config'])

    const forSale = answer({ items: [{ productId: 'soap', amount: 1200 }], nextCursor: null, currency: 'GBP' })
    assert.deepEqual(await shop.products({ collectionId: 'c1', productIds: ['soap', 'ebook'] }), forSale)
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/products?productIds=soap%2Cebook'])
    await shop.products({ collectionId: 'c1' })
    assert.equal(path(), '/public/collection/c1/shop/products')
    answer({ ok: true })

    const input = { lines: [{ productId: 'soap', quantity: 2 }], shippingRateId: 'std', acceptances: { digitalImmediate: true } }
    await shop.checkout({ ...input, collectionId: 'c1' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/checkout', input])

    await shop.orderBySession('cs_test_1', { collectionId: 'c1' })
    assert.equal(path(), '/public/collection/c1/shop/orders/by-session/cs_test_1')

    const mine = answer({ items: [{ id: 'o1' }], nextCursor: 'next-1', count: 12 })
    const page = await shop.myOrders({ collectionId: 'c1', limit: 10 })
    assert.equal(path(), '/public/collection/c1/shop/orders/mine?limit=10')
    assert.deepEqual(page, mine)
    await shop.myOrders({ collectionId: 'c1', limit: 10, cursor: page.nextCursor! })
    assert.equal(path(), '/public/collection/c1/shop/orders/mine?limit=10&cursor=next-1')
  })

  test('browsing, a product page, discounts, back in stock and a parcel', async () => {
    await shop.products({ collectionId: 'c1', category: 'gifts', q: 'lavender', orderBy: [{ amount: 'asc' }] })
    assert.equal(path(), '/public/collection/c1/shop/products?category=gifts&q=lavender&orderBy=amount%3Aasc')

    await shop.product('farm tee', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/shop/products/farm%20tee'])

    await shop.notifyWhenBack('tee', { collectionId: 'c1', variantId: 'M', email: 'a@b.co' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/products/tee/notify', { variantId: 'M', email: 'a@b.co' }])

    const lines = [{ productId: 'soap', quantity: 1 }]
    await shop.checkDiscount({ collectionId: 'c1', code: 'SUMMER10', lines })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/discount', { code: 'SUMMER10', lines }])

    assert.equal(shop.feedUrl({ collectionId: 'c 1' }), 'https://api.test/api/v1/public/collection/c%201/shop/feed.xml')
    assert.equal(shop.feedUrl({ collectionId: 'c1', for: 'meta' }), 'https://api.test/api/v1/public/collection/c1/shop/feed.xml?for=meta')

    const rate = { id: 'std', name: 'Standard', amount: 395, perItem: 100 } as any
    assert.equal(shop.shippingCharge(rate, { items: 3, weight: 0 }), 595)
    const bands = { ...rate, bands: [{ upTo: 10000, amount: 995 }, { upTo: 2000, amount: 595 }] }
    assert.equal(shop.shippingCharge(bands, { items: 1, weight: 1500 }), 595)
    assert.equal(shop.shippingCharge(bands, { items: 1, weight: 12000 }), null)
  })

  test("after the sale: the buyer's order, a change, the receipt, a restored basket", async () => {
    await shop.resolveOrder({ collectionId: 'c1', reference: 'AB12CD34', email: 'a@b.co' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/orders/find', { reference: 'AB12CD34', email: 'a@b.co' }])

    await shop.getOrder('o1', { collectionId: 'c1', key: 'k 1' })
    assert.equal(path(), '/public/collection/c1/shop/orders/o1?key=k%201')
    await shop.getOrder('o1', { collectionId: 'c1' })
    assert.equal(path(), '/public/collection/c1/shop/orders/o1')

    await shop.requestChange('o1', { collectionId: 'c1', kind: 'cancel', key: 'k1' } as any)
    assert.deepEqual([last().method, path(), last().body], ['POST', '/public/collection/c1/shop/orders/o1/requests', { kind: 'cancel', key: 'k1' }])

    await shop.getReceipt('o1', { collectionId: 'c1', key: 'k1' })
    assert.equal(path(), '/public/collection/c1/shop/orders/o1/receipt?key=k1')
    await shop.setReceiptDetails('o1', { collectionId: 'c1', key: 'k1', name: 'Bath Spa Ltd', address: '3 Spa Lane' })
    assert.deepEqual([last().method, path(), last().body], ['PUT', '/public/collection/c1/shop/orders/o1/receipt', { key: 'k1', name: 'Bath Spa Ltd', address: '3 Spa Lane' }])

    await shop.restoreBasket('o1', { collectionId: 'c1', key: 'rk' })
    assert.equal(path(), '/public/collection/c1/shop/orders/o1/basket?key=rk')

    await shop.admin.getReceipt('o1', { collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1/receipt')
    await shop.getOrder('o1', { collectionId: 'c1' })
    assert.equal(path(), '/public/collection/c1/shop/orders/o1')
  })

  test('the seller: discount codes, export, summary, stock, notes dealt with', async () => {
    await shop.admin.listDiscounts({ collectionId: 'c1', active: true, q: 'SUM', limit: 20 })
    assert.equal(path(), '/admin/collection/c1/shop/discounts?active=true&q=SUM&limit=20')
    await shop.admin.createDiscount({ collectionId: 'c1', code: 'SUMMER10', percentOff: 10 })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/discounts', { code: 'SUMMER10', percentOff: 10 }])
    await shop.admin.getDiscount('d1', { collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/discounts/d1')
    await shop.admin.updateDiscount('d1', { collectionId: 'c1', active: false })
    assert.deepEqual([last().method, path(), last().body], ['PATCH', '/admin/collection/c1/shop/discounts/d1', { active: false }])
    await shop.admin.removeDiscount('d1', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['DELETE', '/admin/collection/c1/shop/discounts/d1'])

    await shop.admin.exportOrders({ collectionId: 'c1', from: '2026-10-01', to: '2026-12-31' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/export?from=2026-10-01&to=2026-12-31&as=json')
    await shop.admin.summary({ collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/summary')
    await shop.admin.summary({ collectionId: 'c1', from: '2026-12-01', to: '2026-12-14' })
    assert.equal(path(), '/admin/collection/c1/shop/summary?from=2026-12-01&to=2026-12-14')
    await shop.admin.listStockLevels({ collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/stock')
    await shop.admin.listOrders({ collectionId: 'c1', toSend: true, discountCodeId: 'd1' })
    assert.equal(path(), '/admin/collection/c1/shop/orders?toSend=true&discountCodeId=d1')

    await shop.admin.clearAttention('o1', { collectionId: 'c1', index: 2 })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/attention/2/resolve'])
    await shop.admin.getReceipt('o1', { collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1/receipt')
  })

  test('the seller: settings, Stripe, prices', async () => {
    await shop.admin.settings({ collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/shop/settings'])
    await shop.admin.updateSettings({ collectionId: 'c1', shipping: { rates: [{ id: 'std', label: 'Standard', amount: 395 }] } })
    assert.deepEqual([last().method, path()], ['PUT', '/admin/collection/c1/shop/settings'])

    await shop.admin.connect({ collectionId: 'c1', returnUrl: 'https://x/done', refreshUrl: 'https://x/again' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/connect', { returnUrl: 'https://x/done', refreshUrl: 'https://x/again' }])
    await shop.admin.connectStatus({ collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/connect/status')

    const prices = answer({ items: [{ id: 'p1', productId: 'soap', amount: 1200 }], nextCursor: null, count: 1 })
    assert.deepEqual(await shop.admin.listPrices({ collectionId: 'c1', productId: 'soap', active: true }), prices)
    assert.equal(path(), '/admin/collection/c1/shop/prices?productId=soap&active=true')
    await shop.admin.listPrices({ collectionId: 'c1', limit: 5, cursor: 'next-2' })
    assert.equal(path(), '/admin/collection/c1/shop/prices?limit=5&cursor=next-2')
    answer({ ok: true })
    await shop.admin.setPrice({ collectionId: 'c1', productId: 'soap', amount: 1200, trackStock: true })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/prices', { productId: 'soap', amount: 1200, trackStock: true }])
    await shop.admin.updatePrice('p1', { collectionId: 'c1', amount: 1300 })
    assert.deepEqual([last().method, path(), last().body], ['PATCH', '/admin/collection/c1/shop/prices/p1', { amount: 1300 }])
    await shop.admin.removePrice('p1', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['DELETE', '/admin/collection/c1/shop/prices/p1'])
  })

  test('the seller: orders, ship, refund, delivered, cancel', async () => {
    const orders = answer({ items: [{ id: 'o1', status: 'paid' }], nextCursor: 'next-3', count: 41 })
    const page = await shop.admin.listOrders({ collectionId: 'c1', status: 'paid,fulfilled', limit: 20 })
    assert.equal(path(), '/admin/collection/c1/shop/orders?status=paid%2Cfulfilled&limit=20')
    assert.deepEqual(page, orders)
    await shop.admin.listOrders({ collectionId: 'c1', status: 'paid,fulfilled', limit: 20, cursor: page.nextCursor! })
    assert.equal(path(), '/admin/collection/c1/shop/orders?status=paid%2Cfulfilled&limit=20&cursor=next-3')
    answer({ ok: true })
    await shop.admin.getOrder('o1', { collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1')
    await shop.admin.ship('o1', { collectionId: 'c1', carrier: 'Royal Mail', trackingNumber: 'AB123' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/shop/orders/o1/ship', { carrier: 'Royal Mail', trackingNumber: 'AB123' }])
    await shop.admin.refund('o1', { collectionId: 'c1', lines: [{ itemId: 'l1', quantity: 1 }], reason: 'damaged' })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/refund'])
    await shop.admin.markDelivered('l2', { collectionId: 'c1', orderId: 'o1', reference: 'TKT-9' })
    assert.equal(path(), '/admin/collection/c1/shop/orders/o1/lines/l2/delivered')
    await shop.admin.cancelCheckout('o1', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/orders/o1/expire'])
  })

  test('the seller: moving a shop in puts imported products on sale', async () => {
    const items = [{ productId: 'tee', weight: 200, options: [{ name: 'Small', sku: 'TEE-S', amount: 1500, stock: 3 }] }]
    await shop.admin.importSale({ collectionId: 'c1', currency: 'GBP', items })
    assert.deepEqual([last().method, path()], ['POST', '/admin/collection/c1/shop/import'])
    assert.deepEqual(last().body, { currency: 'GBP', items })
    // The SDK 2 shape is refused before anything is sent.
    const sent = calls.length
    await assert.rejects((shop.admin.importSale as any)('c1', { items }), /shop\.admin\.importSale\(\{ collectionId, items/)
    assert.equal(calls.length, sent)
  })

  test('formatMoney: minor units as the person reads them', () => {
    assert.equal(shop.formatMoney(1299, 'GBP', 'en-GB'), '£12.99')
    assert.equal(shop.formatMoney(500, 'EUR', 'en-GB'), '€5.00')
    assert.equal(shop.formatMoney(100, 'NOPE'), '1.00 NOPE')
  })
})
