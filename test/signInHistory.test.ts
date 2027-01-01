import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { signInHistory } from '../src/api/signInHistory'

// signInHistory.*: each call goes to the route prove serves (server/api/authKit/account.js /sign-ins,
// collectionAdmin/contacts.js /:contactId/sign-ins, collectionAdmin/signIns.js /staff, platform/signIns.js),
// with paging and filters in the query, and returns the page as it came.

describe('signInHistory', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string }[]
  const page = { items: [{ id: 'e1', at: '2026-12-13T10:00:00.000Z', outcome: 'success', method: 'password', methodLabel: 'Password' }], nextCursor: 'WyIyMDI2LTEyLTEzIiwiZTEiXQ' }

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url).replace('https://api.test/api/v1', '') })
      return new Response(JSON.stringify(page), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]

  test('your own sign-ins', async () => {
    assert.deepEqual(await signInHistory.mine({ clientId: 'kit1' }), page)
    assert.deepEqual(last(), { method: 'GET', url: '/authkit/kit1/account/sign-ins' })
    await signInHistory.mine({ clientId: 'kit1', limit: 10, cursor: page.nextCursor })
    assert.equal(last().url, `/authkit/kit1/account/sign-ins?limit=10&cursor=${page.nextCursor}`)
  })

  test('a contact', async () => {
    await signInHistory.admin.listForContact({ collectionId: 'c1', contactId: 'ct 1', outcome: 'failed' })
    assert.deepEqual(last(), { method: 'GET', url: '/admin/collection/c1/contacts/ct%201/sign-ins?outcome=failed' })
  })

  test('the staff, all or one person', async () => {
    await signInHistory.admin.listStaff({ collectionId: 'c1' })
    assert.equal(last().url, '/admin/collection/c1/sign-ins/staff')
    await signInHistory.admin.listStaff({ collectionId: 'c1', userId: 'u1', limit: 50 })
    assert.equal(last().url, '/admin/collection/c1/sign-ins/staff?userId=u1&limit=50')
  })

  test('platform admins, by account', async () => {
    await signInHistory.admin.listForUser({ userId: 'u1', limit: 5 })
    assert.equal(last().url, '/platform/sign-ins?userId=u1&limit=5')
  })
})
