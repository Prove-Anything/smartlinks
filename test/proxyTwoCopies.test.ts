import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'

// A host can put SDK 2 and SDK 3 on one page. In proxyMode each copy keeps its own waiting calls, so each
// needs its own listener for the host's answers: exactly one, or a stream's events would arrive twice.

type Sdk = typeof import('../src/http')

const SRC = path.resolve(__dirname, '../src') + path.sep

/** A copy of the SDK with its own module state, as a second bundle on the page would be. */
function loadCopy(): Sdk {
  const ours = () => Object.keys(require.cache).filter((k) => k.startsWith(SRC))
  const kept = ours().map((k) => [k, require.cache[k]] as const)
  for (const k of ours()) delete require.cache[k]
  try {
    return require('../src/http')
  } finally {
    for (const k of ours()) delete require.cache[k]
    for (const [k, m] of kept) require.cache[k] = m
  }
}

describe('two SDK copies on one page, in proxyMode', () => {
  let listeners: Array<(e: { data: any }) => void>
  let sent: any[]
  let first: Sdk
  let second: Sdk

  const win = () => (globalThis as any).window
  const tell = (data: any) => { for (const fn of [...listeners]) fn({ data }) }
  const answer = (path: string, data: any) =>
    tell({ _smartlinksProxyResponse: true, id: sent.find((m) => m.path === path).id, data })
  const settle = () => new Promise((r) => setTimeout(r, 5))

  beforeEach(() => {
    listeners = []
    sent = []
    ;(globalThis as any).window = {
      location: new URL('https://app.example/'),
      parent: { postMessage: (msg: any) => { sent.push(msg) } },
      addEventListener: (type: string, fn: any) => { if (type === 'message') listeners.push(fn) },
      removeEventListener: (type: string, fn: any) => { if (type === 'message') listeners = listeners.filter((l) => l !== fn) },
    }
    first = loadCopy()
    second = loadCopy()
    assert.notEqual(first, second)
    for (const sdk of [first, second]) {
      sdk.configureSdkCache({ enabled: false })
      sdk.initializeApi({ baseURL: 'https://api.test/api/v1', proxyMode: true, proxyTimeoutMs: 300, iframeAutoResize: false })
    }
    listeners = [] // only what the calls themselves install
  })
  afterEach(() => { delete (globalThis as any).window })

  test('both get their answers', async () => {
    const a = first.post('/a', {})
    await settle()
    const b = second.post('/b', {})
    await settle()
    answer('/b', { from: 'b' })
    answer('/a', { from: 'a' })
    assert.deepEqual(await Promise.all([a, b]), [{ from: 'a' }, { from: 'b' }])
  })

  test('each installs one listener, however many calls it makes', async () => {
    const calls = [first.post('/1', {}), first.post('/2', {}), second.post('/3', {}), second.post('/4', {})]
    await settle()
    assert.equal(listeners.length, 2)
    for (const p of ['/1', '/2', '/3', '/4']) answer(p, { p })
    assert.deepEqual(await Promise.all(calls), [{ p: '/1' }, { p: '/2' }, { p: '/3' }, { p: '/4' }])
  })

  test('a stream hears each event once, in either copy', async () => {
    for (const [sdk, p] of [[first, '/s1'], [second, '/s2']] as const) {
      const warmUp = sdk.post(`${p}/before`, {})
      await settle()
      answer(`${p}/before`, {})
      await warmUp
      const stream = await sdk.requestStream<{ n: number }>(p, { method: 'POST', body: {} })
      const { id } = sent.find((m) => m.path === p)
      tell({ _smartlinksProxyStream: true, id, phase: 'event', data: { n: 1 } })
      tell({ _smartlinksProxyStream: true, id, phase: 'event', data: { n: 2 } })
      tell({ _smartlinksProxyStream: true, id, phase: 'end' })
      const heard: number[] = []
      for await (const e of stream) heard.push(e.n)
      assert.deepEqual(heard, [1, 2])
    }
  })

  test('beside an older copy, which goes by a mark on the window: we listen anyway, and never add the mark', async () => {
    const a = first.post('/a', {})
    await settle()
    assert.equal('_smartlinksProxyListener' in win(), false) // or an older copy would never listen
    win()._smartlinksProxyListener = true // an older copy makes its first call
    const b = second.post('/b', {})
    await settle()
    assert.equal(listeners.length, 2)
    answer('/a', 1)
    answer('/b', 2)
    assert.deepEqual(await Promise.all([a, b]), [1, 2])
  })

  test("Forge's preview clears the mark before each copy's first call: one listener each, and the mark is left set", async () => {
    const calls: Promise<unknown>[] = []
    for (const [sdk, p] of [[first, '/a'], [second, '/b']] as const) {
      win()._smartlinksProxyListener = undefined
      calls.push(sdk.post(p, {}))
      await settle()
    }
    assert.equal(listeners.length, 2)
    assert.equal(win()._smartlinksProxyListener, true) // or an older copy's next call would listen again
    answer('/a', 1)
    answer('/b', 2)
    assert.deepEqual(await Promise.all(calls), [1, 2])
  })
})
