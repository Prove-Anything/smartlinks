import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { publicAccess } from '../src/api/publicAccess'
import { tags } from '../src/api/tags'
import { SmartlinksApiError } from '../src/types/error'

// publicAccess.*: each call goes to the route prove serves (server/services/publicAccess.js, read at
// GET /public/collection/:id/publicAccess and saved through the publicAccess settings group), and the two
// refusals a closed business answers with are told apart on the error.

describe('publicAccess', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]
  let reply: { status: number; body: any }

  beforeEach(() => {
    calls = []
    reply = { status: 200, body: {} }
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      if (reply.status === 204) return new Response(null, { status: 204 })
      return new Response(JSON.stringify(reply.body), { status: reply.status, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace('https://api.test/api/v1', ''), last().body]
  const levels = { products: 'anyone', items: 'anyone', places: 'link', facts: 'anyone', appData: 'anyone', people: 'team', files: 'anyone', commerce: 'anyone' }

  test('anyone reads the levels', async () => {
    reply = { status: 200, body: { levels } }
    assert.deepEqual(await publicAccess.get({ collectionId: 'c 1' }), { levels })
    assert.deepEqual(call(), ['GET', '/public/collection/c%201/publicAccess', undefined])
  })

  test('an admin reads the levels with the team and whether anything was saved', async () => {
    const byUrl: Record<string, { status: number; body: any }> = {
      '/public/collection/c1/publicAccess': { status: 200, body: { levels } },
      '/admin/collection/c1/settings/publicAccess': { status: 200, body: { preset: 'custom', groups: levels, teamUserGroups: ['warehouse'] } },
    }
    ;(globalThis as any).fetch = async (url: string) => {
      const r = byUrl[String(url).replace('https://api.test/api/v1', '')]
      return r.status === 204 ? new Response(null, { status: 204 }) : new Response(JSON.stringify(r.body), { status: r.status, headers: { 'content-type': 'application/json' } })
    }
    assert.deepEqual(await publicAccess.admin.get({ collectionId: 'c1' }), { levels, saved: true, preset: 'custom', teamUserGroups: ['warehouse'] })
    assert.deepEqual(await publicAccess.adminIf(true).get({ collectionId: 'c1' }), { levels, saved: true, preset: 'custom', teamUserGroups: ['warehouse'] })
    assert.deepEqual(await publicAccess.adminIf(false).get({ collectionId: 'c1' }), { levels })
    // nothing saved yet: the admin read answers 204
    byUrl['/admin/collection/c1/settings/publicAccess'] = { status: 204, body: null }
    assert.deepEqual(await publicAccess.admin.get({ collectionId: 'c1' }), { levels, saved: false, preset: 'custom', teamUserGroups: [] })
  })

  test('an admin saves it: the collection goes in the address, the rest in the body', async () => {
    reply = { status: 200, body: { preset: 'custom', groups: levels, teamUserGroups: [] } }
    await publicAccess.admin.set({ collectionId: 'c1', groups: { places: 'link', people: 'team' }, teamUserGroups: [] })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/settings/publicAccess', { groups: { places: 'link', people: 'team' }, teamUserGroups: [] }])
    await publicAccess.admin.set({ collectionId: 'c1', start: 'website' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/settings/publicAccess', { start: 'website' }])
    await publicAccess.admin.set({ collectionId: 'c1', preset: 'internal' })
    assert.deepEqual(call(), ['POST', '/admin/collection/c1/settings/publicAccess', { preset: 'internal' }])
  })

  test('the two refusals are told apart on the error', async () => {
    reply = { status: 401, body: { errorText: 'Sign in to see this', errorCode: 'SIGN_IN_REQUIRED' } }
    const signIn = await publicAccess.get({ collectionId: 'c1' }).catch((e) => e)
    assert.ok(signIn instanceof SmartlinksApiError)
    assert.equal(signIn.needsSignIn(), true)
    assert.equal(signIn.isNotPublic(), false)

    reply = { status: 403, body: { errorText: 'This is not available here', errorCode: 'NOT_PUBLIC' } }
    const closed = await publicAccess.get({ collectionId: 'c1' }).catch((e) => e)
    assert.equal(closed.isNotPublic(), true)
    assert.equal(closed.needsSignIn(), false)

    // an ordinary 401 or 403 is neither
    reply = { status: 403, body: { errorText: 'No', errorCode: 'FORBIDDEN' } }
    const other = await publicAccess.get({ collectionId: 'c1' }).catch((e) => e)
    assert.equal(other.isNotPublic(), false)
    assert.equal(other.needsSignIn(), false)
  })

  test('a scan answer carries access when the business has closed its items', async () => {
    reply = { status: 200, body: { tagId: 'T1', collectionId: 'c1', access: 'signedIn' } }
    const found = await tags.resolveTag({ tagId: 'T1' })
    assert.equal(found.access, 'signedIn')
    assert.equal(found.collectionId, 'c1')
  })
})
