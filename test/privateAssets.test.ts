import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache, setGrantToken } from '../src/http'
import { assets } from '../src/api/asset'
import { files } from '../src/api/files'
import { assetRef, isRecordAssetRef, assetLinkExpired } from '../src/types/asset'
import * as sdk from '../src/index'

// Private assets (docs/private-assets.md): each call goes to the route prove serves
// (server/api/public/assetUpload.js, server/api/admin/collectionAdmin/assets.js and files.js, and the proof upload
// route), with the body the server reads (`private`).

describe('private assets', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any; headers: Record<string, string> }[]
  let reply: any

  beforeEach(() => {
    calls = []
    reply = { ok: true }
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: false })
    setGrantToken(undefined)
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      const raw = init.body
      const body = raw instanceof FormData ? raw : typeof raw === 'string' ? JSON.parse(raw) : raw
      const headers: Record<string, string> = {}
      for (const [k, v] of Object.entries(init.headers || {})) headers[k.toLowerCase()] = String(v)
      calls.push({ method, url: String(url), body, headers })
      // A resumable upload's storage session: everything is already there
      if (String(url).startsWith('https://storage.test/')) return new Response(null, { status: 200 })
      return new Response(JSON.stringify(reply), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch; setGrantToken(undefined); configureSdkCache({ enabled: false }) })

  const last = () => calls[calls.length - 1]
  const path = (c = last()) => c.url.replace('https://api.test/api/v1', '')
  const scope = { type: 'proof', collectionId: 'c1', productId: 'p1', proofId: 'pr1' } as const
  const privateAnswer = {
    id: 'a1', access: 'private', url: null, assetUrl: null, thumbnail: null,
    link: { url: 'https://api.test/api/v1/public/media/t/original.jpg', thumbnail: 'https://api.test/api/v1/public/media/t/thumb.webp', expiresAt: '2026-12-13T15:00:00.000Z' },
  }

  test('upload: private: true is sent as the form field `private`, and the answer carries its link', async () => {
    reply = privateAnswer
    const file = new File(['abc'], 'beach.jpg', { type: 'image/jpeg' })
    const a = await assets.upload({ scope, file, appId: 'photo-memory', private: true })
    assert.equal(last().method, 'POST')
    assert.equal(path(), '/public/collection/c1/product/p1/proof/pr1/asset?appId=photo-memory')
    assert.equal((last().body as FormData).get('private'), 'true')
    assert.equal(a.access, 'private')
    assert.equal(a.url, null)
    assert.equal(a.link!.expiresAt, '2026-12-13T15:00:00.000Z')

    await assets.upload({ scope, file })
    assert.equal((last().body as FormData).get('private'), null, 'not asked: the field is left out')

    await assets.admin.upload({ scope: { type: 'collection', collectionId: 'c1' }, file, private: true })
    assert.equal(path(), '/admin/collection/c1/asset')
    assert.equal((last().body as FormData).get('private'), 'true')
  })

  test('resumable upload: private: true is in the start body; the finished answer is the private asset', async () => {
    const file = new File(['x'.repeat(10)], 'clip.mp4', { type: 'video/mp4' })
    reply = { uploadId: 'u1', sessionUrl: 'https://storage.test/session', expiresAt: '2026-12-20T00:00:00Z' }
    const handle = await assets.createResumableUpload({ scope, file, appId: 'photo-memory', private: true })
    assert.equal(path(), '/public/collection/c1/asset/resumable')
    assert.deepEqual(last().body, { filename: 'clip.mp4', mime: 'video/mp4', appId: 'photo-memory', productId: 'p1', proofId: 'pr1', private: true })

    reply = privateAnswer
    const done = await handle.start()
    assert.equal(path(), '/public/collection/c1/asset/resumable/u1/complete')
    assert.equal(done.access, 'private')

    reply = { uploadId: 'u2', sessionUrl: 'https://storage.test/session', expiresAt: '2026-12-20T00:00:00Z' }
    await assets.admin.createResumableUpload({ scope, file })
    assert.equal(path(), '/admin/collection/c1/asset/resumable')
    assert.equal('private' in last().body, false, 'not asked: not sent')
  })

  test('assets.link: the public link route, purpose when given, and the share grant goes along', async () => {
    reply = { url: 'https://x/original.jpg', thumbnail: 'https://x/thumb.webp', expiresAt: '2026-12-13T15:00:00.000Z' }
    const l = await assets.link('a1', { collectionId: 'c1' })
    assert.deepEqual([last().method, path()], ['GET', '/public/collection/c1/asset/a1/link'])
    assert.deepEqual(l, reply)
    assert.equal(last().headers['x-grant-token'], undefined)

    setGrantToken('grant-1')
    await assets.link('a1', { collectionId: 'c1', purpose: 'once' })
    assert.equal(path(), '/public/collection/c1/asset/a1/link?purpose=once')
    assert.equal(last().headers['x-grant-token'], 'grant-1')
  })

  test('assets.link is never served from the SDK cache: each call asks again', async () => {
    configureSdkCache({ enabled: true })
    reply = { url: 'https://x/1', expiresAt: '2026-12-13T15:00:00.000Z' }
    await assets.link('a1', { collectionId: 'c1' })
    reply = { url: 'https://x/2', expiresAt: '2026-12-13T16:00:00.000Z' }
    const second = await assets.link('a1', { collectionId: 'c1' })
    assert.equal(calls.length, 2)
    assert.equal(second.url, 'https://x/2')
  })

  test('assets.admin.link: the admin route; a public asset answers its lasting address', async () => {
    reply = { url: 'https://cdn/sites/c1/a/a2', permanent: true }
    const l = await assets.admin.link('a2', { collectionId: 'c1', purpose: 'view' })
    assert.deepEqual([last().method, path()], ['GET', '/admin/collection/c1/asset/a2/link?purpose=view'])
    assert.equal(l.permanent, true)
    assert.equal(l.expiresAt, undefined)
  })

  test('assets.admin.list can ask for private uploads', async () => {
    reply = { items: [], nextCursor: null }
    await assets.admin.list({ collectionId: 'c1', include: ['private', 'temporary'] })
    assert.equal(path(), '/admin/collection/c1/asset?include=private%2Ctemporary')
  })

  test('files.admin.keep: private: true is sent; without it the body is empty', async () => {
    await files.admin.keep('f1', { collectionId: 'c1', private: true })
    assert.deepEqual([last().method, path(), last().body], ['POST', '/admin/collection/c1/files/f1/keep', { private: true }])
    await files.admin.keep('f1', { collectionId: 'c1' })
    assert.deepEqual(last().body, {})
  })

  test('assetRef: an id, an asset or a filled-in reference all become a bare { $asset }', () => {
    assert.deepEqual(assetRef('a1'), { $asset: 'a1' })
    assert.deepEqual(assetRef({ id: 'a1', url: null } as any), { $asset: 'a1' })
    assert.deepEqual(assetRef({ $asset: 'a1', url: 'https://x', expiresAt: '2026-12-13T15:00:00Z' }), { $asset: 'a1' })
    assert.throws(() => assetRef(''))
  })

  test('isRecordAssetRef tells a reference from anything else', () => {
    assert.equal(isRecordAssetRef({ $asset: 'a1' }), true)
    assert.equal(isRecordAssetRef({ $asset: 'a1', url: 'https://x', access: 'private' }), true)
    assert.equal(isRecordAssetRef({ id: 'a1', url: 'https://x' }), false)
    assert.equal(isRecordAssetRef('a1'), false)
    assert.equal(isRecordAssetRef(null), false)
    assert.equal(isRecordAssetRef([{ $asset: 'a1' }]), false)
  })

  test('assetLinkExpired: a minute early by default; public and unfilled references never expire', () => {
    const now = Date.parse('2026-12-13T14:00:00Z')
    assert.equal(assetLinkExpired({ expiresAt: '2026-12-13T15:00:00Z' }, undefined, now), false)
    assert.equal(assetLinkExpired({ expiresAt: '2026-12-13T14:00:30Z' }, undefined, now), true, 'within the minute')
    assert.equal(assetLinkExpired({ expiresAt: '2026-12-13T14:00:30Z' }, 0, now), false)
    assert.equal(assetLinkExpired({ expiresAt: '2026-12-13T13:00:00Z' }, 0, now), true)
    assert.equal(assetLinkExpired({}, undefined, now), false)
    assert.equal(assetLinkExpired(null, undefined, now), false)
    assert.equal(assetLinkExpired({ expiresAt: 'not a date' }, undefined, now), false)
  })

  test('the package exports the helpers for apps', () => {
    assert.equal(typeof sdk.assetRef, 'function')
    assert.equal(typeof sdk.isRecordAssetRef, 'function')
    assert.equal(typeof sdk.assetLinkExpired, 'function')
    assert.equal(typeof sdk.assets.link, 'function')
    assert.equal(typeof sdk.assets.admin.link, 'function')
  })
})
