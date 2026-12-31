import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache } from '../src/http'
import { assets } from '../src/api/asset'
import { SdkArgumentsError } from '../src/args'
import * as sized from '../src/utils/sizedImage'

// The Media library's calls (prove: server/docs/design/media-tags-and-sizes.md). Each goes to the route prove
// serves (api/admin/collectionAdmin/assets.js, mediaLibrary.js; api/public/collection/assetSized.js) with the
// method and body the server reads.

const BASE = 'https://api.test/api/v1'
const CDN = 'https://cdn.smartlinks.app'

describe('media library: search, descriptions and suggestions', () => {
  const realFetch = globalThis.fetch
  let calls: { method: string; url: string; body: any }[]

  beforeEach(() => {
    calls = []
    initializeApi({ baseURL: BASE, apiKey: 'k' })
    configureSdkCache({ enabled: false })
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const method = (init.method || 'GET').toUpperCase()
      calls.push({ method, url: String(url), body: init.body ? JSON.parse(init.body) : undefined })
      return new Response(JSON.stringify({ items: [], nextCursor: null }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch })

  const last = () => calls[calls.length - 1]
  const call = () => [last().method, last().url.replace(BASE, ''), last().body]
  const A = '/admin/collection/c1/asset'
  const M = '/admin/collection/c1/media-library'

  test('the asset list sends q, beside the filters and paging it already sent', async () => {
    await assets.admin.list({ collectionId: 'c1', q: 'red shoe', limit: 50 })
    assert.deepEqual(call(), ['GET', `${A}?q=red+shoe&limit=50`, undefined])
    await assets.admin.list({ collectionId: 'c1', assetType: 'Image', labels: 'summer', q: ' trainers ', orderBy: [{ name: 'asc' }], cursor: 'x' })
    assert.deepEqual(call(), ['GET', `${A}?assetType=Image&labels=summer&q=trainers&orderBy=name%3Aasc&cursor=x`, undefined])
  })

  test('no search, or an empty one, sends no q', async () => {
    await assets.admin.list({ collectionId: 'c1' })
    assert.deepEqual(call(), ['GET', A, undefined])
    await assets.admin.list({ collectionId: 'c1', q: '   ', limit: 10 })
    assert.deepEqual(call(), ['GET', `${A}?limit=10`, undefined])
  })

  test('a description is saved with the file', async () => {
    await assets.admin.update('a/1', { collectionId: 'c1', description: 'Red trainers on a beach' })
    assert.deepEqual(call(), ['PUT', `${A}/a%2F1`, { description: 'Red trainers on a beach' }])
    await assets.admin.update('a1', { collectionId: 'c1', description: '' })
    assert.deepEqual(call(), ['PUT', `${A}/a1`, { description: '' }])
  })

  test('suggest for one picture; accept and dismiss', async () => {
    await assets.admin.suggest('a1', { collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${A}/a1/suggest`, {}])
    await assets.admin.decideSuggestions('a1', { collectionId: 'c1', accept: { tags: ['trainers'], description: true } })
    assert.deepEqual(call(), ['POST', `${A}/a1/suggestions`, { accept: { tags: ['trainers'], description: true } }])
    await assets.admin.decideSuggestions('a1', { collectionId: 'c1', dismiss: { tags: 'all' } })
    assert.deepEqual(call(), ['POST', `${A}/a1/suggestions`, { dismiss: { tags: 'all' } }])
    await assets.admin.decideSuggestions('a1', { collectionId: 'c1', accept: { tags: ['beach'] }, dismiss: { tags: ['sand'], description: true } })
    assert.deepEqual(call(), ['POST', `${A}/a1/suggestions`, { accept: { tags: ['beach'] }, dismiss: { tags: ['sand'], description: true } }])
  })

  test('the library settings: read, change, start a run, stop it', async () => {
    const lib = assets.library.admin
    await lib.getSettings({ collectionId: 'c1' })
    assert.deepEqual(call(), ['GET', M, undefined])
    await lib.updateSettings({ collectionId: 'c1', suggestions: false })
    assert.deepEqual(call(), ['PUT', M, { suggestions: false }])
    await lib.updateSettings({ collectionId: 'c1', language: null })
    assert.deepEqual(call(), ['PUT', M, { language: null }])
    await lib.suggest({ collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${M}/suggest`, {}])
    await lib.suggest({ collectionId: 'c1', limit: 200 })
    assert.deepEqual(call(), ['POST', `${M}/suggest`, { limit: 200 }])
    await lib.stop({ collectionId: 'c1' })
    assert.deepEqual(call(), ['POST', `${M}/suggest/stop`, {}])
  })

  test('a call written the SDK 2 way is refused before anything is sent', async () => {
    await assert.rejects(() => (assets.admin.suggest as any)('c1', 'a1'), SdkArgumentsError)
    await assert.rejects(() => (assets.admin.decideSuggestions as any)('c1', 'a1', { accept: { tags: 'all' } }), SdkArgumentsError)
    await assert.rejects(() => (assets.library.admin.getSettings as any)('c1'), SdkArgumentsError)
    await assert.rejects(() => (assets.library.admin.updateSettings as any)('c1', { suggestions: false }), SdkArgumentsError)
    await assert.rejects(() => (assets.library.admin.suggest as any)('c1', { limit: 5 }), SdkArgumentsError)
    await assert.rejects(() => (assets.library.admin.stop as any)('c1'), SdkArgumentsError)
    assert.equal(calls.length, 0)
  })

  test('the address helpers make no request', () => {
    assets.sizedUrl(`${CDN}/sites/c1/files/a.jpg`, 640)
    assets.srcSet(`${CDN}/sites/c1/files/a.jpg`)
    assert.equal(calls.length, 0)
  })
})

describe('media library: a picture at a width', () => {
  const picture = `${CDN}/sites/acme/files/2026/12/red shoe-123.jpg`
  const enc = encodeURIComponent(picture)
  const at = (w: number, base = BASE) => `${base}/public/collection/acme/asset/sized?src=${enc}&w=${w}`

  beforeEach(() => { initializeApi({ baseURL: BASE, apiKey: 'k' }) })

  test('sizedUrl: the route, the business read from the address, the address encoded', () => {
    assert.equal(assets.sizedUrl(picture, 640), at(640))
    assert.equal(assets.sizedUrl(`  ${picture}  `, 1920), at(1920))
    // The lasting link and a bucket address are library addresses too
    assert.equal(
      assets.sizedUrl(`${CDN}/sites/acme/a/7b0c1d9e-1111-4222-8333-444455556666`, 320),
      `${BASE}/public/collection/acme/asset/sized?src=${encodeURIComponent(`${CDN}/sites/acme/a/7b0c1d9e-1111-4222-8333-444455556666`)}&w=320`,
    )
    assert.match(assets.sizedUrl('https://storage.googleapis.com/some-bucket/sites/acme/files/a.png', 320)!, /\/public\/collection\/acme\/asset\/sized\?src=https%3A%2F%2Fstorage\.googleapis\.com/)
    // A query on the address is kept inside src, never loose in the sized address
    assert.equal(assets.sizedUrl(`${picture}?v=2&x=1`, 640), `${BASE}/public/collection/acme/asset/sized?src=${encodeURIComponent(`${picture}?v=2&x=1`)}&w=640`)
  })

  test('sizedUrl: a width is rounded up to the next one the API makes, as the API does', () => {
    assert.equal(assets.sizedUrl(picture, 1), at(320))
    assert.equal(assets.sizedUrl(picture, 321), at(640))
    assert.equal(assets.sizedUrl(picture, 800), at(1280))
    assert.equal(assets.sizedUrl(picture, 1281), at(1920))
    assert.equal(assets.sizedUrl(picture, 4000), at(1920))
    for (const bad of [0, -5, NaN, Infinity, undefined, null, 'wide', '']) assert.equal(assets.sizedUrl(picture, bad as any), undefined, String(bad))
    assert.deepEqual([...assets.SIZED_WIDTHS], [320, 640, 1280, 1920])
  })

  test('srcSet: every width, each with its w mark', () => {
    assert.equal(assets.srcSet(picture), `${at(320)} 320w, ${at(640)} 640w, ${at(1280)} 1280w, ${at(1920)} 1920w`)
  })

  test('nothing for an address that is not a library picture', () => {
    const others = [
      'http://cdn.smartlinks.app/sites/acme/files/a.jpg',   // not https
      'https://images.example.com/photos/a.jpg',            // somewhere else
      'https://cdn.smartlinks.app/sites/acme',              // no file under the business
      'https://cdn.smartlinks.app/sites/acme/',
      'https://cdn.smartlinks.app/sites//files/a.jpg',
      'https://example.com/?next=/sites/acme/files/a.jpg',  // only in the query, not the path
      '/sites/acme/files/a.jpg',                            // relative
      'data:image/png;base64,AAAA',
      'blob:https://app.example.com/1b2c',
      'not an address',
      '',
      null,
      undefined,
      42,
      {},
    ]
    for (const address of others) {
      assert.equal(assets.sizedUrl(address as any, 640), undefined, String(address))
      assert.equal(assets.srcSet(address as any), undefined, String(address))
    }
  })

  test('nothing for a GIF or an SVG, whatever the case or the query', () => {
    for (const name of ['a.gif', 'a.GIF', 'logo.svg', 'logo.SVG', 'a.gif?v=2', 'logo.svg#top']) {
      assert.equal(assets.sizedUrl(`${CDN}/sites/acme/files/${name}`, 640), undefined, name)
      assert.equal(assets.srcSet(`${CDN}/sites/acme/files/${name}`), undefined, name)
    }
    // Only the ending counts
    assert.ok(assets.srcSet(`${CDN}/sites/acme/files/gif-of-the-day.svg.png`))
  })

  test('the business id is read as written in the address', () => {
    assert.match(assets.sizedUrl(`${CDN}/sites/my%20shop/files/a.jpg`, 320)!, /\/public\/collection\/my%20shop\/asset\/sized\?/)
    assert.equal(sized.libraryPictureOwner(`${CDN}/sites/my%20shop/files/a.jpg`), 'my shop')
    assert.equal(sized.libraryPictureOwner(`${CDN}/sites/%E0%A4%A/files/a.jpg`), null)   // not readable
  })

  test('the API base: the one given, else the SDK\'s own, else the standard one', () => {
    assert.equal(assets.sizedUrl(picture, 640, { apiBase: 'https://eu.example.com/api/v1/' }), at(640, 'https://eu.example.com/api/v1'))
    assert.equal(assets.srcSet(picture, { apiBase: 'https://eu.example.com/api/v1' })!.split(', ')[0], `${at(320, 'https://eu.example.com/api/v1')} 320w`)
    assert.equal(assets.sizedUrl(picture, 640), at(640))
    // The plain functions know nothing of the SDK: they need no set-up
    assert.equal(sized.sizedUrl(picture, 640), at(640, 'https://smartlinks.app/api/v1'))
    assert.equal(sized.srcSet(picture, '  ')!.split(', ').length, 4)
    assert.equal(sized.sizedUrl(picture, 640, 'https://x.test/api/v1///'), at(640, 'https://x.test/api/v1'))
  })
})
