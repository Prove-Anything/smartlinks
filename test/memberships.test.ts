import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { memberships } from '../src/api/memberships'

// memberships.*: each call goes to the route prove serves (server/api/public/collection/memberships.js and
// server/api/admin/collectionAdmin/memberships.js), with the method and body the server expects.

describe('memberships', () => {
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
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]

  test('a member: plans, joining, mine, cancel, resume, change, billing', async () => {
    const open = answer({ items: [{ id: 'p1', name: 'Gold', prices: [{ id: 'pr1', amount: 1500, currency: 'GBP', interval: 'month' }] }], nextCursor: null })
    assert.deepEqual(await memberships.plans({ collectionId: 'c1' }), open)
    assert.deepEqual(call(), ['GET', '/public/collection/c1/memberships/plans', undefined])
    answer({ ok: true })
    const input = { priceId: 'pr1', successUrl: 'https://club.test/welcome', cancelUrl: 'https://club.test/join' }
    await memberships.start({ ...input, collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/start', input])
    const mine = answer({ items: [{ id: 's1', live: true }], nextCursor: null })
    assert.deepEqual(await memberships.mine({ collectionId: 'c1' }), mine)
    assert.deepEqual(call(), ['GET', '/public/collection/c1/memberships/mine', undefined])
    answer({ ok: true })
    await memberships.cancel('s/1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s%2F1/cancel', {}])
    await memberships.resume('s1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s1/resume', {}])
    await memberships.change('s1', { collectionId: 'c1', priceId: 'pr2' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s1/change', { priceId: 'pr2' }])
    await memberships.billingLink('s1', { collectionId: 'c1', returnUrl: 'https://club.test/me' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s1/billing', { returnUrl: 'https://club.test/me' }])
  })

  test('the business: plans, prices, members, grants', async () => {
    const plans = answer({ items: [{ id: 'p1', name: 'Gold', prices: [] }], nextCursor: 'next-1', count: 3 })
    const planPage = await memberships.admin.listPlans({ collectionId: 'c1', active: true })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/plans?active=true', undefined])
    assert.deepEqual(planPage, plans)
    await memberships.admin.listPlans({ collectionId: 'c1', active: true, limit: 1, cursor: planPage.nextCursor! })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/plans?active=true&limit=1&cursor=next-1', undefined])
    answer({ ok: true })
    await memberships.admin.createPlan({ collectionId: 'c1', name: 'Gold', grants: { level: 'gold', rank: 2 } })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/plans', { name: 'Gold', grants: { level: 'gold', rank: 2 } }])
    await memberships.admin.updatePlan('p1', { collectionId: 'c1', active: false })
    assert.deepEqual(call(), ['PATCH', '/admin/collection/c1/memberships/plans/p1', { active: false }])
    await memberships.admin.setPrice('p1', { collectionId: 'c1', amount: 1500, interval: 'month', trialDays: 14 })
    assert.deepEqual(call(), ['PUT', '/admin/collection/c1/memberships/plans/p1/prices', { amount: 1500, interval: 'month', trialDays: 14 }])
    await memberships.admin.removePrice('pr1', { collectionId: 'c1' })
    assert.deepEqual(call().slice(0, 2), ['DELETE', '/admin/collection/c1/memberships/prices/pr1'])
    const members = answer({ items: [{ id: 's1', planId: 'p1' }], nextCursor: 'next-2', count: 70 })
    const memberPage = await memberships.admin.list({ collectionId: 'c1', live: true, planId: 'p1' })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/subscriptions?live=true&planId=p1', undefined])
    assert.deepEqual(memberPage, members)
    await memberships.admin.list({ collectionId: 'c1', live: true, planId: 'p1', cursor: memberPage.nextCursor! })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/subscriptions?live=true&planId=p1&cursor=next-2', undefined])
    answer({ ok: true })
    await memberships.admin.grant({ collectionId: 'c1', planId: 'p1', contactId: 'ct1', note: 'Founder' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions', { planId: 'p1', contactId: 'ct1', note: 'Founder' }])
    await memberships.admin.cancel('s1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions/s1/cancel', {}])
    // atPeriodEnd is gone: refused before anything is sent, never silently turned into an end-of-period cancel.
    await assert.rejects(() => memberships.admin.cancel('s1', { collectionId: 'c1', atPeriodEnd: false } as never), /memberships\.admin\.end/)
    await memberships.admin.end('s1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions/s1/end', {}])
    await memberships.admin.reapply('s1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions/s1/reapply', {}])
  })

  test('a year paid once: what renewing costs, renewing, staff renewing, ending between dates', async () => {
    const offer = answer({ price: { id: 'pr9', amount: 6000, currency: 'GBP', display: '£60.00' }, endsAt: '2028-04-01T00:00:00.000Z' })
    assert.deepEqual(await memberships.renewal('s1', { collectionId: 'c1' }), offer)
    assert.deepEqual(call(), ['GET', '/public/collection/c1/memberships/s1/renewal', undefined])
    answer({ checkoutUrl: 'https://checkout.stripe.test/x', sessionId: 'cs_1' })
    await memberships.renew('s1', { collectionId: 'c1', successUrl: 'https://club.test/welcome' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s1/renew', { successUrl: 'https://club.test/welcome' }])
    await memberships.renew('s1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', '/public/collection/c1/memberships/s1/renew', {}])
    answer({ id: 's1' })
    await memberships.admin.extend('s1', { collectionId: 'c1', note: 'Paid cash at the desk' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/memberships/subscriptions/s1/extend', { note: 'Paid cash at the desk' }])
    answer({ items: [], nextCursor: null })
    await memberships.admin.list({ collectionId: 'c1', live: true, endsAt: { lte: '2027-05-01T00:00:00.000Z' } })
    assert.deepEqual(call(), ['GET', '/admin/collection/c1/memberships/subscriptions?live=true&endsAt%5Blte%5D=2027-05-01T00%3A00%3A00.000Z', undefined])
  })

  test('describePrice says it the way people do', () => {
    assert.equal(memberships.describePrice({ amount: 1500, currency: 'GBP', interval: 'month' }, 'en-GB'), '£15 a month')
    assert.equal(memberships.describePrice({ amount: 15000, currency: 'GBP', interval: 'year' }, 'en-GB'), '£150 a year')
    assert.equal(memberships.describePrice({ amount: 3999, currency: 'GBP', interval: 'month', intervalCount: 3 }, 'en-GB'), '£39.99 every 3 months')
    assert.equal(memberships.describePrice({ amount: 9900, currency: 'GBP', interval: null }, 'en-GB'), '£99 once')
  })
})
