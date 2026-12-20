import { describe, test, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import { readContext } from '../src/context'
import { functionPath } from '../src/api/functions'
import { setAppContext, setAppChannel } from '../src/http'

// An app served as a public website ("app site") gets its context from the host page's
// window.__SMARTLINKS_SITE__ — the LOWEST-precedence source, so URL params and props still win.

const setUrl = (href: string | null) => {
  ;(globalThis as any).window = href ? { location: new URL(href) } : undefined
}

// Scoped: node:test runs a file's top-level hooks before EVERY test in the process (all files).
describe('app site context', () => {
beforeEach(() => {
  setUrl(null)
  delete (globalThis as any).__SMARTLINKS_SITE__
  setAppContext('acme--booking')
  setAppChannel(undefined)
})

test('a site page knows its collection and app with no URL params', () => {
  setUrl('https://bloom.smartlinks.host/book')
  ;(globalThis as any).__SMARTLINKS_SITE__ = { collectionId: 'colBloom', appId: 'acme--booking', channel: 'stable', host: 'bloom.smartlinks.host' }
  const ctx = readContext()
  assert.equal(ctx.collectionId, 'colBloom')
  assert.equal(ctx.appId, 'acme--booking')
  assert.equal(ctx.appChannel, undefined) // stable needs no channel
})

test("an app page on the business's address knows where it lives (basePath)", () => {
  setUrl('https://debs.smartlinks.host/_apps/game/#/play')
  ;(globalThis as any).__SMARTLINKS_SITE__ = { collectionId: 'colDebs', appId: 'acme--game', channel: 'stable', host: 'debs.smartlinks.host', basePath: '/_apps/game' }
  const ctx = readContext()
  assert.equal(ctx.collectionId, 'colDebs')
  assert.equal(ctx.basePath, '/_apps/game')
  ;(globalThis as any).__SMARTLINKS_SITE__ = { collectionId: 'colDebs', appId: 'acme--game', basePath: 'javascript:x' }
  assert.equal(readContext().basePath, undefined)
})

test('URL params and props still win over the site', () => {
  setUrl('https://bloom.smartlinks.host/?collectionId=fromUrl')
  ;(globalThis as any).__SMARTLINKS_SITE__ = { collectionId: 'colBloom', appId: 'acme--booking' }
  assert.equal(readContext().collectionId, 'fromUrl')
  assert.equal(readContext({ collectionId: 'fromProps' }).collectionId, 'fromProps')
})

test("a dev-installed site calls its own channel's functions", () => {
  setUrl('https://bloom-dev.smartlinks.host/')
  ;(globalThis as any).__SMARTLINKS_SITE__ = { collectionId: 'colBloom', appId: 'acme--booking', channel: 'dev' }
  assert.equal(functionPath('public', 'colBloom', 'book'), '/fn/public/collection/colBloom/app/acme--booking/dev/functions/book')
})

after(() => {
  delete (globalThis as any).__SMARTLINKS_SITE__
  setUrl(null)
})
})

describe('variant and batch on the link', () => {
  beforeEach(() => {
    ;(globalThis as any).window = undefined
    delete (globalThis as any).__SMARTLINKS_SITE__
  })
  after(() => { ;(globalThis as any).window = undefined })

  test("the link's ?variant= and ?batch= read as variantId and batchId", () => {
    ;(globalThis as any).window = { location: new URL('https://smartlinks.app/p/col/prod?variant=red&batch=L42') }
    const ctx = readContext({ collectionId: 'col', productId: 'prod' })
    assert.equal(ctx.variantId, 'red')
    assert.equal(ctx.batchId, 'L42')
    assert.equal(ctx.batch, 'L42') // the raw name stays readable
  })

  test("the host's props win over the address", () => {
    ;(globalThis as any).window = { location: new URL('https://smartlinks.app/p/col/prod?batch=L42') }
    assert.equal(readContext({ batchId: 'B7' }).batchId, 'B7')
  })

  test('a framed app gets them as variantId / batchId on its hash address', () => {
    ;(globalThis as any).window = { location: new URL('https://app.example/#/?collectionId=col&batchId=L42') }
    assert.equal(readContext().batchId, 'L42')
    assert.equal(readContext().variantId, undefined)
  })
})
