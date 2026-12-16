import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { dpp } from '../src/api/dpp'

// dpp.*: each call goes to the route prove serves (server/api/admin/collectionAdmin/dpp.js and
// server/api/public/dpp.js), with the method and body the server expects. Single things are unwrapped
// from the reply; lists come back as the API sends them for version 2027-01: { items, nextCursor }.

describe('dpp', () => {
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

  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]
  const A = '/admin/collection/c1/dpp'

  test('connecting a brand to the registry', async () => {
    reply = { items: [{ environment: 'acc' }], nextCursor: null }
    assert.deepEqual(await dpp.registry.admin.list({ collectionId: 'c1' }), { items: [{ environment: 'acc' }], nextCursor: null })
    assert.deepEqual(call(), ['GET', `${A}/registry`, undefined])
    reply = { registry: { environment: 'acc', nextStep: 'enter-service-account' } }
    assert.equal((await dpp.registry.admin.makeKey('acc', { collectionId: 'c1', alg: 'ES384' })).nextStep, 'enter-service-account')
    assert.deepEqual(call(), ['POST', `${A}/registry/acc/key`, { alg: 'ES384' }])
    await dpp.registry.admin.get('acc', { collectionId: 'c1' })
    assert.deepEqual(call(), ['GET', `${A}/registry/acc`, undefined])
    const ids = { clientId: 'sa1', kid: 'k1', orgIdentifier: 'org_1' }
    await dpp.registry.admin.set('acc', { ...ids, collectionId: 'c1' })
    assert.deepEqual(call(), ['PUT', `${A}/registry/acc`, ids])
    await dpp.registry.admin.check('acc', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${A}/registry/acc/check`, {}])
    await dpp.registry.admin.enrolPractice({ collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${A}/registry/practice/enrol`, {}])
  })

  test('passports: publish by what they are for, versions, withdraw', async () => {
    const input = { productId: 'p1', productGroup: 'BATTERIES', productSubGroup: 'EV', granularity: 'item' as const, public: { a: 1 } }
    await dpp.passports.admin.upsert({ ...input, collectionId: 'c1' })
    assert.deepEqual(call(), ['PUT', `${A}/passports/by-anchor`, input])
    await dpp.passports.admin.upsert({ ...input, collectionId: 'c1', merge: true })
    assert.deepEqual(call(), ['PUT', `${A}/passports/by-anchor?replace=false`, input])
    await dpp.passports.admin.upsertMany({ collectionId: 'c1', items: [input] })
    assert.deepEqual(call(), ['POST', `${A}/passports/bulk`, { passports: [input] }])
    reply = { items: [{ id: 'x1' }], nextCursor: 'next-page' }
    const page = await dpp.passports.admin.list({ collectionId: 'c1', productId: 'p1', status: 'active', limit: 1 })
    assert.deepEqual(call(), ['GET', `${A}/passports?productId=p1&status=active&limit=1`, undefined])
    assert.deepEqual(page, { items: [{ id: 'x1' }], nextCursor: 'next-page' })
    reply = { items: [], nextCursor: null }
    assert.equal((await dpp.passports.admin.list({ collectionId: 'c1', productId: 'p1', limit: 1, cursor: page.nextCursor! })).nextCursor, null)
    assert.deepEqual(call(), ['GET', `${A}/passports?productId=p1&limit=1&cursor=next-page`, undefined])
    reply = { passport: { id: 'x/1' } }
    assert.equal((await dpp.passports.admin.get('x/1', { collectionId: 'c1' })).id, 'x/1')
    assert.deepEqual(call(), ['GET', `${A}/passports/x%2F1`, undefined])
    await dpp.passports.admin.update('x1', { collectionId: 'c1', replace: true, public: { b: 2 } })
    assert.deepEqual(call(), ['PUT', `${A}/passports/x1?replace=true`, { public: { b: 2 } }])
    reply = { items: [{ version: 2 }, { version: 1 }], nextCursor: null }
    assert.deepEqual((await dpp.passports.admin.versions({ collectionId: 'c1', passportId: 'x1' })).items.map((v) => v.version), [2, 1])
    assert.deepEqual(call(), ['GET', `${A}/passports/x1/versions`, undefined])
    await dpp.passports.admin.withdraw('x1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${A}/passports/x1/withdraw`, {}])
    await dpp.passports.admin.restore('x1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${A}/passports/x1/restore`, {}])
  })

  test('registering, tasks, groups and the public read', async () => {
    await dpp.admin.register({ collectionId: 'c1', env: 'acc', passportIds: ['x1', 'x2'], wait: true })
    assert.deepEqual(call(), ['POST', `${A}/registry/acc/register`, { passportIds: ['x1', 'x2'], wait: true }])
    reply = { items: [], nextCursor: null }
    assert.deepEqual(await dpp.tasks.admin.list({ collectionId: 'c1', env: 'acc' }), { items: [], nextCursor: null })
    assert.deepEqual(call(), ['GET', `${A}/registry/acc/tasks`, undefined])
    reply = { task: { taskId: 't1', status: 'COMPLETED' } }
    assert.equal((await dpp.tasks.admin.refresh('t1', { collectionId: 'c1', env: 'acc' })).status, 'COMPLETED')
    assert.deepEqual(call(), ['POST', `${A}/registry/acc/tasks/t1/refresh`, {}])
    reply = { items: [{ productGroup: 'BATTERIES' }], nextCursor: null }
    assert.equal((await dpp.admin.groups({ collectionId: 'c1' })).items[0].productGroup, 'BATTERIES')
    assert.deepEqual(call(), ['GET', `${A}/groups`, undefined])
    reply = { uniqueProductIdentifier: 'https://smartlinks.app/api/v1/public/dpp/c1/x1' }
    await dpp.read('x1', { collectionId: 'c1', version: 2 })
    assert.deepEqual(call(), ['GET', '/public/dpp/c1/x1?version=2', undefined])
  })
})
