import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { signInHistory } from '../src/api/signInHistory'
import { integrations } from '../src/api/integrations'

// signInHistory.* and the integration library: each call goes to the route prove serves, and the library's
// single answers come back as the connector itself (SDK 3: `get` answers the thing).

describe('sign-in history and the integration library', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]
  let reply: any

  beforeEach(() => {
    calls = []
    reply = { items: [], nextCursor: null }
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      calls.push({ method: (init.method || 'GET').toUpperCase(), url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const path = () => last().url.replace('https://api.test/api/v1', '')

  test('sign-in history: mine, a contact, the staff, a person', async () => {
    await signInHistory.mine({ clientId: 'site1', limit: 20 })
    assert.equal(path(), '/authkit/site1/account/sign-ins?limit=20')
    await signInHistory.admin.listForContact({ collectionId: 'c1', contactId: 'ct1', outcome: 'failed', cursor: 'n1' })
    assert.equal(path(), '/admin/collection/c1/contacts/ct1/sign-ins?outcome=failed&cursor=n1')
    await signInHistory.admin.listStaff({ collectionId: 'c1', userId: 'u1' })
    assert.equal(path(), '/admin/collection/c1/sign-ins/staff?userId=u1')
    await signInHistory.admin.listForUser({ userId: 'u1' })
    assert.equal(path(), '/platform/sign-ins?userId=u1')
  })

  test('the integration library: list, add, read, options, agent actions, remove', async () => {
    await integrations.admin.listLibrary({ collectionId: 'c1' })
    assert.equal(path(), '/admin/collection/c1/integrations/connectors/library')

    reply = { connector: { appId: 'lib.hubspot' } }
    assert.deepEqual(await integrations.admin.addLibraryConnector({ collectionId: 'c1', slug: 'hubspot' }), { appId: 'lib.hubspot' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/integrations/connectors/library', { slug: 'hubspot' }])
    assert.deepEqual(await integrations.admin.getConnector('lib.hubspot', { collectionId: 'c1' }), { appId: 'lib.hubspot' })
    assert.equal(path(), '/admin/collection/c1/integrations/connectors/lib.hubspot')
    assert.deepEqual(await integrations.admin.setConnectorAgentActions('lib.hubspot', { collectionId: 'c1', actions: ['create-contact'] }), { appId: 'lib.hubspot' })
    assert.deepEqual([last().method, path(), last().body], ['PUT', '/admin/collection/c1/integrations/connectors/lib.hubspot/agent-actions', { actions: ['create-contact'] }])

    reply = { options: [] }
    await integrations.admin.getConnectorActionOptions('lib.hubspot', { collectionId: 'c1', action: 'add_contact_to_list', prop: 'listId' })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/integrations/connectors/lib.hubspot/actions/add_contact_to_list/options', { prop: 'listId', values: {} }])

    reply = { id: 'lib.hubspot', deleted: true }
    await integrations.admin.removeLibraryConnector('lib.hubspot', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['DELETE', '/admin/collection/c1/integrations/connectors/lib.hubspot'])
  })
})
