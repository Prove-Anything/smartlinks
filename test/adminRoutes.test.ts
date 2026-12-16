import { describe, test } from 'node:test'
import assert from 'node:assert/strict'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as ts from 'typescript'
import * as SL from '../src'

// `.admin` means "needs an admin sign-in", everywhere (docs/conventions.md, "Admin and public"): a call
// under `.admin` asks for an admin route, and no other call does. This test makes every SDK function
// run against a fake network and looks at the route each one asks for, so a new call that reaches an
// admin route under a plain name fails here, and so does a public call filed under `.admin`.

const importESM = new Function('u', 'return import(u)') as (u: string) => Promise<any>
const surfaceLib = importESM(pathToFileURL(path.resolve(__dirname, '..', 'scripts/lib/surface.mjs')).href)

/** Calls whose route can't say who may call them, with the reason. */
const ALLOWED: Record<string, string> = {
  'assets.admin.createResumableUpload': 'Uses the public route when it is given an upload token, which the stand-in arguments include.',
}

/**
 * Routes that need an admin sign-in: a business's own (`/admin/…`) and the platform's (`/platform/…`). An
 * app's server functions have the same two sides under `/fn` (`/fn/admin/…`, `/fn/public/…`).
 */
const adminRoute = (url: string) => /^(\/fn)?\/(admin|platform)(\/|$|\?)/.test(url)

const LISTY = /^(items|texts|ids|tags|labels|events|records|rows|files|codes|lines|members|contacts|products|keys|names|urls|steps|values)$/i
const OBJY = /^(body|data|config|where|params|options|opts|query|filter|settings|input|payload|event|scope|policy|context|meta|metadata|range|patch|changes|values|address|request|message|content|select|sort)$/
/** An object that answers any property with something plausible: an id, a list, a flag, a number. */
const bag = (depth = 0): any => new Proxy({}, {
  get(_t, k) {
    if (typeof k === 'symbol' || k === 'then' || k === 'toJSON' || k === 'length') return undefined
    if (LISTY.test(k)) return ['x']
    if (OBJY.test(k) && depth < 2) return bag(depth + 1)
    if (/^(is|has|include|with|all|force|admin|replace|merge|dryRun)/.test(k)) return false
    if (/(limit|count|quantity|amount|by|offset|size|max|min|page)$/i.test(k)) return 1
    return 'x'
  },
  has: () => true,
  ownKeys: () => ['collectionId'],
  getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true, value: 'x' }),
})
const argFor = (type: string): any => {
  const t = (type || '').trim()
  if (/^string\b/.test(t) || /^'[^']*'/.test(t)) return 'x'
  if (/^number\b/.test(t)) return 1
  if (/^boolean\b/.test(t)) return false
  if (/=>/.test(t) && !/^\{/.test(t)) return () => {}
  if (/\[\]$/.test(t) || /^Array</.test(t)) return ['x']
  if (/^(File|Blob)\b/.test(t)) return new Blob(['x'])
  return bag()
}

describe('`.admin` means an admin route, and only `.admin` does', () => {
  test('every call asks for the kind of route its name says', async () => {
    const surface = (await surfaceLib).readSurface(ts)
    const realFetch = globalThis.fetch
    let seen: string[] = []
    globalThis.fetch = (async (url: any, init: any) => {
      seen.push(String(url && url.url ? url.url : url).replace('http://probe.test', ''))
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ items: [], id: 'x', token: 'x' }), text: async () => '{}', blob: async () => ({}), body: null, clone() { return this } }
    }) as any
    const quiet = () => {}
    process.on('unhandledRejection', quiet)
    const wrong: string[] = []
    let probed = 0
    try {
      SL.initializeApi({ baseURL: 'http://probe.test', apiKey: 'k', bearerToken: 't' } as any)
      for (const f of surface.functions) {
        if (f.fn === 'adminIf' || ALLOWED[f.path]) continue
        const fn = f.path.split('.').reduce((o: any, k: string) => (o == null ? o : o[k]), SL as any)
        if (typeof fn !== 'function') continue
        const decl = f.decls[f.decls.length - 1]
        const args = decl.parameters.map((p: any) => argFor(p.type ? p.type.getText() : 'any'))
        seen = []
        try {
          const res = fn(...args)
          if (res && typeof res.then === 'function') await Promise.race([res.catch(quiet), new Promise((ok) => setTimeout(ok, 50))])
          else if (res && typeof res[Symbol.asyncIterator] === 'function') await Promise.race([res[Symbol.asyncIterator]().next().catch(quiet), new Promise((ok) => setTimeout(ok, 50))])
        } catch { /* stopped before it asked for anything: nothing to learn from this one */ }
        if (!seen.length) continue
        probed++
        const named = f.path.split('.').includes('admin')
        const asksAdmin = seen.every(adminRoute), asksPublic = seen.every((u) => !adminRoute(u))
        if (named && !asksAdmin) wrong.push(`${f.path} is under .admin but asks for ${seen[0]}`)
        if (!named && !asksPublic) wrong.push(`${f.path} asks for ${seen.find(adminRoute)}: it needs an admin, so it belongs in .admin`)
      }
    } finally {
      globalThis.fetch = realFetch
      process.off('unhandledRejection', quiet)
    }
    assert.deepEqual(wrong, [])
    // Most of the SDK must have been reached, or this test has gone blind.
    assert.ok(probed > 800, `only ${probed} calls asked for a route`)
  })
})
