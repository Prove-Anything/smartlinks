import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { initializeApi, configureSdkCache, invalidateCache } from '../src/http'
import { products } from '../src/api/products'
import { onDataChanged, postDataChanged, watchDataChanged, _resetDataChanged } from '../src/dataChanged'
import type { DataChangedEvent } from '../src/dataChanged'

// The host says records changed behind the page's back (the assistant applied a change, another app
// saved). The SDK forgets the reads it kept for them, then tells the app so its open screen reads again.

describe('data changed: the host tells an open screen to read again', () => {
  const realFetch = globalThis.fetch
  let names: Record<string, string> = {}
  let calls: string[] = []

  // A stand-in for the app's frame: a window with a parent, and the listeners put on it.
  const parent = { name: 'host' }
  let listeners: Array<(e: any) => void> = []
  const frame = {
    parent,
    addEventListener: (type: string, fn: (e: any) => void) => { if (type === 'message') listeners.push(fn) },
    removeEventListener: (type: string, fn: (e: any) => void) => { listeners = listeners.filter((l) => l !== fn) },
  }
  /** Run with the frame's window in place (reads run without it, as plain fetches). */
  const inFrame = <T>(fn: () => T): T => {
    ;(globalThis as any).window = frame
    try { return fn() } finally { delete (globalThis as any).window }
  }
  /** The host posts a message into the frame. */
  const hostSays = (data: unknown, source: unknown = parent) => inFrame(() => { for (const l of [...listeners]) l({ source, data }) })

  const read = (collectionId: string, productId: string) => products.get(collectionId, productId, false)

  beforeEach(() => {
    names = { 'c1/bed': 'Bed', 'c1/chair': 'Chair', 'c2/bed': 'Other bed' }
    calls = []
    listeners = []
    _resetDataChanged()
    initializeApi({ baseURL: 'https://api.test/api/v1', apiKey: 'k' })
    configureSdkCache({ enabled: true })
    invalidateCache()
    // What initializeApi does inside a frame: listen, with the cache's own forget.
    inFrame(() => watchDataChanged((pathPart) => invalidateCache(pathPart)))
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const path = String(url).replace('https://api.test/api/v1', '')
      calls.push(`${init.method || 'GET'} ${path}`)
      const m = /collection\/([^/]+)\/products?\/([^/?]+)/.exec(path)
      const key = m ? `${m[1]}/${m[2]}` : ''
      return new Response(JSON.stringify({ id: m?.[2], name: names[key] }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch; invalidateCache(); _resetDataChanged(); delete (globalThis as any).window })

  test('a kept product read is forgotten when the host says that product changed, and the app is told', async () => {
    const heard: DataChangedEvent[] = []
    inFrame(() => onDataChanged((e) => heard.push(e)))

    assert.equal((await read('c1', 'bed')).name, 'Bed')
    names['c1/bed'] = 'Bed (with a picture)' // the assistant changed it
    assert.equal((await read('c1', 'bed')).name, 'Bed', 'a public read is kept: still the old answer')
    assert.equal(calls.length, 1)

    hostSays({ type: 'smartlinks:data-changed', collectionId: 'c1', changes: [{ type: 'product', id: 'bed', status: 'updated' }], source: 'assistant' })

    assert.equal(heard.length, 1)
    assert.equal(heard[0].collectionId, 'c1')
    assert.equal(heard[0].source, 'assistant')
    assert.deepEqual(heard[0].changes, [{ type: 'product', id: 'bed', status: 'updated' }])
    assert.equal(heard[0].touches({ type: 'product', id: 'bed' }), true)
    assert.equal(heard[0].touches({ type: 'product' }), true)
    assert.equal(heard[0].touches({ type: 'product', id: 'chair' }), false)
    assert.equal(heard[0].touches({ type: 'proof' }), false)
    assert.equal((await read('c1', 'bed')).name, 'Bed (with a picture)')
    assert.equal(calls.length, 2)
  })

  test('kept reads are forgotten even when the app never listens', async () => {
    await read('c1', 'bed')
    names['c1/bed'] = 'changed'
    hostSays({ type: 'smartlinks:data-changed', collectionId: 'c1', changes: [{ type: 'product', id: 'bed' }] })
    assert.equal((await read('c1', 'bed')).name, 'changed')
  })

  test('"something changed" clears what is kept for that collection and nothing else', async () => {
    const heard: DataChangedEvent[] = []
    inFrame(() => onDataChanged((e) => heard.push(e)))
    await read('c1', 'bed')
    await read('c2', 'bed')
    names['c1/bed'] = 'new'
    names['c2/bed'] = 'new too'

    hostSays({ type: 'smartlinks:data-changed', collectionId: 'c1' })

    assert.deepEqual(heard[0].changes, [])
    assert.equal(heard[0].touches({ type: 'product', id: 'anything' }), true, 'the host could not say what: everything is open')
    assert.equal((await read('c1', 'bed')).name, 'new')
    assert.equal((await read('c2', 'bed')).name, 'Other bed', "another collection's kept read stays")
  })

  test('a change with no known address (a contact) clears the collection', async () => {
    await read('c1', 'bed')
    names['c1/bed'] = 'new'
    hostSays({ type: 'smartlinks:data-changed', collectionId: 'c1', changes: [{ type: 'contact', id: 'x1' }] })
    assert.equal((await read('c1', 'bed')).name, 'new')
  })

  test('only the parent window is believed, and only this message', async () => {
    const heard: DataChangedEvent[] = []
    inFrame(() => onDataChanged((e) => heard.push(e)))
    await read('c1', 'bed')
    names['c1/bed'] = 'new'

    hostSays({ type: 'smartlinks:data-changed', collectionId: 'c1' }, { name: 'some other window' })
    hostSays({ type: 'smartlinks:navigate', path: '/' })
    hostSays('smartlinks:data-changed')

    assert.equal(heard.length, 0)
    assert.equal((await read('c1', 'bed')).name, 'Bed')
  })

  test('stopping stops, and one listener failing does not stop the others', () => {
    let a = 0
    let b = 0
    const offA = inFrame(() => onDataChanged(() => { a++; throw new Error('boom') }))
    inFrame(() => onDataChanged(() => { b++ }))
    hostSays({ type: 'smartlinks:data-changed' })
    assert.deepEqual([a, b], [1, 1])
    offA()
    hostSays({ type: 'smartlinks:data-changed' })
    assert.deepEqual([a, b], [1, 2])
  })

  test('outside a frame, listening does nothing', () => {
    let n = 0
    const off = onDataChanged(() => { n++ }) // no window at all
    off()
    assert.equal(n, 0)
  })

  test('the host side posts one clean message', () => {
    const posted: any[] = []
    const target = { postMessage: (m: unknown, origin: string) => posted.push({ m, origin }) } as unknown as Window
    postDataChanged(target, {
      collectionId: 'c1',
      changes: [{ type: 'product', id: 'bed', status: 'created' }, { id: 'no type' } as any, { type: 'proof', id: 'p1', productId: 'bed', extra: 'dropped' } as any],
      source: 'assistant',
    })
    postDataChanged(target)
    postDataChanged(null, { collectionId: 'c1' }) // no frame: nothing, no throw
    assert.deepEqual(posted, [
      { m: { type: 'smartlinks:data-changed', collectionId: 'c1', changes: [{ type: 'product', id: 'bed', status: 'created' }, { type: 'proof', id: 'p1', productId: 'bed' }], source: 'assistant' }, origin: '*' },
      { m: { type: 'smartlinks:data-changed', changes: [] }, origin: '*' },
    ])
  })
})
