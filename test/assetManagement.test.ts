import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import * as SL from '../src/api'
import { initializeApi, configureSdkCache } from '../src/http'

// Asset management (a paid add-on): each call goes to the prove route that serves it, with the body prove reads.

describe('assets.management', () => {
  const realFetch = globalThis.fetch
  let sent: { method: string; url: string; body: any }[] = []
  beforeEach(() => {
    sent = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      sent.push({ method: (init.method || 'GET').toUpperCase(), url: String(url).replace('https://api.test/api/v1', ''), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify({ id: 'a1', items: [], nextCursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const A = '/admin/collection/c1/asset/a1'

  test('settings', async () => {
    await SL.assets.management.admin.getSettings({ collectionId: 'c1' })
    await SL.assets.management.admin.updateSettings({ collectionId: 'c1', approvalRequired: true, steps: [{ name: 'Brand', group: 'brand' }] })
    assert.deepEqual(sent[0], { method: 'GET', url: '/admin/collection/c1/asset-management', body: undefined })
    assert.equal(sent[1].method, 'PUT')
    assert.equal(sent[1].url, '/admin/collection/c1/asset-management')
    assert.deepEqual(sent[1].body, { approvalRequired: true, steps: [{ name: 'Brand', group: 'brand' }] })
  })

  test('approval, fields, rights, withdraw, history', async () => {
    const m = SL.assets.management
    await m.admin.submit('a1', { collectionId: 'c1', note: 'for the spring campaign' })
    await m.admin.decide('a1', { collectionId: 'c1', decision: 'changes', comment: 'Crop tighter' })
    await m.admin.setFields('a1', { collectionId: 'c1', values: { campaign: 'Spring', old: null } })
    await m.admin.setRights('a1', { collectionId: 'c1', until: null, licence: 'Getty' })
    await m.admin.withdraw('a1', { collectionId: 'c1', reason: 'Pulled' })
    await m.admin.reinstate('a1', { collectionId: 'c1' })
    await m.admin.history('a1', { collectionId: 'c1', limit: 50 })
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), [
      `POST ${A}/submit`, `POST ${A}/decision`, `PUT ${A}/fields`, `PUT ${A}/rights`,
      `POST ${A}/withdraw`, `POST ${A}/reinstate`, `GET ${A}/history?limit=50`,
    ])
    assert.deepEqual(sent[0].body, { note: 'for the spring campaign' })
    assert.deepEqual(sent[1].body, { decision: 'changes', comment: 'Crop tighter' })
    assert.deepEqual(sent[2].body, { values: { campaign: 'Spring', old: null } })
    // until: null is sent (no end date); left out would mean unchanged
    assert.deepEqual(sent[3].body, { until: null, licence: 'Getty' })
    assert.deepEqual(sent[4].body, { reason: 'Pulled' })
  })

  test('shares: the public calls a site uses, and the business\'s own', async () => {
    const sh = SL.assets.shares
    await sh.mine({ collectionId: 'c1' })
    await sh.open('id.sig', { collectionId: 'c1' })
    await sh.download('id.sig', { collectionId: 'c1', assetId: 'a1' })
    await sh.admin.list({ collectionId: 'c1', state: 'active', limit: 20 })
    await sh.admin.get('s1', { collectionId: 'c1' })
    await sh.admin.create({ collectionId: 'c1', name: 'Partners', rule: { labels: ['portal'] }, access: 'signed_in', userGroups: ['partners'] })
    await sh.admin.update('s1', { collectionId: 'c1', expiresAt: null })
    await sh.admin.revoke('s1', { collectionId: 'c1' })
    await SL.assets.management.admin.updateSettings({ collectionId: 'c1', shareInteraction: { appId: 'media-library', interactionId: 't1' } })
    const S = '/admin/collection/c1/asset-shares'
    assert.deepEqual(sent.map((s) => `${s.method} ${s.url}`), [
      'GET /public/collection/c1/share',
      'GET /public/collection/c1/share/id.sig?format=json',
      'GET /public/collection/c1/share/id.sig/file/a1?format=json',
      `GET ${S}?limit=20&state=active`, `GET ${S}/s1`, `POST ${S}`, `PUT ${S}/s1`, `POST ${S}/s1/revoke`,
      'PUT /admin/collection/c1/asset-management',
    ])
    assert.deepEqual(sent[5].body, { name: 'Partners', rule: { labels: ['portal'] }, access: 'signed_in', userGroups: ['partners'] })
    // expiresAt: null is sent (no end date); left out would mean unchanged
    assert.deepEqual(sent[6].body, { expiresAt: null })
    assert.deepEqual(sent[8].body, { shareInteraction: { appId: 'media-library', interactionId: 't1' } })
  })

  test('off until a business switches it on', () => {
    assert.equal(SL.appConfiguration.resolveEnabled({}, 'assetManagement'), false)
    assert.equal(SL.appConfiguration.resolveEnabled({ enabled: { assetManagement: false } }, 'assetManagement'), false)
    assert.equal(SL.appConfiguration.resolveEnabled({ enabled: { assetManagement: true } }, 'assetManagement'), true)
  })

  test('admin list filters by approval state', async () => {
    await SL.assets.admin.list({ collectionId: 'c1', reviewState: ['none', 'approved'] })
    assert.equal(sent[0].url, '/admin/collection/c1/asset?reviewState=none%2Capproved')
  })
})
