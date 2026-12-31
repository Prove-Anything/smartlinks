import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, setBearerToken, SmartlinksApiError, API_VERSION } from '../src/index'
import { auth } from '../src/api/auth'
import { IframeResponder } from '../src/iframeResponder'

// "Nobody is signed in" has one name for an app on SDK 3, NOT_SIGNED_IN, wherever it is said: by the server, by
// the SDK before it asks, and by the page that frames the app. An app on SDK 2 in that frame keeps its old name.

describe('nobody is signed in', () => {
  afterEach(() => setBearerToken(undefined))

  it('auth.getAccount says so without asking the server', async () => {
    initializeApi({ baseURL: 'https://api.test/api/v1', force: true } as any)
    setBearerToken(undefined)
    await assert.rejects(() => auth.getAccount(), (e: unknown) => {
      assert.ok(e instanceof SmartlinksApiError)
      assert.equal(e.statusCode, 401)
      assert.equal(e.errorCode, 'NOT_SIGNED_IN')
      return true
    })
  })

  it('the framing page answers with the name the framed app knows', async () => {
    initializeApi({ baseURL: 'https://api.test/api/v1', force: true } as any)
    setBearerToken(undefined)
    const said = async (headers?: Record<string, string>) => {
      const sent: any[] = []
      const r: any = Object.create(IframeResponder.prototype)
      r.cache = {}
      r.getCachedResponse = () => null
      r.sendResponse = (_e: unknown, m: any) => sent.push(m)
      await r.handleProxyRequest({ _smartlinksProxyRequest: true, id: '1', method: 'GET', path: 'public/auth/account', headers }, {} as any)
      assert.equal(sent[0].statusCode, 401)
      return sent[0].errorBody.errorCode
    }
    assert.equal(await said({ 'SmartLinks-Version': API_VERSION }), 'NOT_SIGNED_IN')
    assert.equal(await said({ 'smartlinks-version': '2027-06' }), 'NOT_SIGNED_IN')
    assert.equal(await said({ 'SmartLinks-Version': '2026-11' }), 'NOT_AUTHENTICATED')
    assert.equal(await said(undefined), 'NOT_AUTHENTICATED')
  })
})
