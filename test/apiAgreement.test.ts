import { describe, test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as ts from 'typescript'
import { initializeApi, configureSdkCache, invalidateCache, requestWithOptions } from '../src/http'
import { appConfiguration } from '../src/api/appConfiguration'
import { collections } from '../src/api/collection'
import { products } from '../src/api/products'
import { proofs } from '../src/api/proof'
import { app } from '../src/api/appObjects'

// Places where SDK 3 said one thing and the API did another (found in the docs review of 16 Dec 2026).
// Each test pins the SDK to what the API really answers or reads: the routes are named beside each.

const BASE = 'https://api.test/api/v1'
type Call = { method: string; path: string; body: any }

describe('SDK 3 agrees with what the API answers', () => {
  const realFetch = globalThis.fetch
  let calls: Call[] = []
  /** What the fake API answers: (call) => [status, body]. A 204 has no body. */
  let answer: (call: Call) => [number, any] = () => [200, {}]

  beforeEach(() => {
    calls = []
    answer = () => [200, {}]
    initializeApi({ baseURL: BASE, apiKey: 'k' })
    configureSdkCache({ enabled: true })
    invalidateCache()
    ;(globalThis as any).fetch = async (url: string, init: any = {}) => {
      const call: Call = { method: init.method || 'GET', path: String(url).replace(BASE, ''), body: init.body ? JSON.parse(init.body) : undefined }
      calls.push(call)
      const [status, body] = answer(call)
      return status === 204
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
    }
  })
  afterEach(() => { globalThis.fetch = realFetch; invalidateCache() })

  // ── 1. A read answered 204 (no body) ───────────────────────────────────────────────────────────────
  // api/admin/collectionAdmin/apps.js, product/apps.js, product/variantsApps.js, product/batchesApps.js and
  // settingGroups.js answer `response.status(204).send()` where nothing is stored.

  test('appConfiguration.admin.getConfig: nothing saved (a 204) is {}, at every scope', async () => {
    answer = () => [204, null]
    const scopes = [
      [{ collectionId: 'c1' }, '/admin/collection/c1/app/faq'],
      [{ collectionId: 'c1', productId: 'p1' }, '/admin/collection/c1/product/p1/app/faq'],
      [{ collectionId: 'c1', productId: 'p1', variantId: 'v1' }, '/admin/collection/c1/product/p1/variant/v1/app/faq'],
      [{ collectionId: 'c1', productId: 'p1', batchId: 'b1' }, '/admin/collection/c1/product/p1/batch/b1/app/faq'],
    ] as const
    for (const [scope, expected] of scopes) {
      assert.deepEqual(await appConfiguration.admin.getConfig({ appId: 'faq', ...scope }), {})
      assert.equal(calls[calls.length - 1].path, expected)
    }
  })

  test('appConfiguration.admin.getConfig: a saved config comes back as it is', async () => {
    answer = () => [200, { title: 'FAQ', admin: { note: 'x' } }]
    assert.deepEqual(await appConfiguration.admin.getConfig({ appId: 'faq', collectionId: 'c1' }), { title: 'FAQ', admin: { note: 'x' } })
  })

  test('the widget reads built on the admin config work where nothing is saved', async () => {
    answer = () => [204, null]
    assert.deepEqual(await appConfiguration.admin.listWidgetInstances({ appId: 'faq', collectionId: 'c1' }), [])
  })

  test('collections.getSettings: a group that does not exist (a 204) is null, public and admin', async () => {
    answer = () => [204, null]
    assert.equal(await collections.getSettings('c1', { settingGroup: 'theme' }), null)
    assert.equal(await collections.admin.getSettings('c1', { settingGroup: 'theme' }), null)
    assert.deepEqual(calls.map((c) => c.path), ['/public/collection/c1/settings/theme', '/admin/collection/c1/settings/theme'])
  })

  test('an empty answer is not kept: the group made a moment later is read', async () => {
    answer = () => [204, null]
    assert.equal(await collections.getSettings('c1', { settingGroup: 'theme' }), null)
    answer = () => [200, { id: 'theme', colour: 'red' }]
    assert.deepEqual(await collections.getSettings('c1', { settingGroup: 'theme' }), { id: 'theme', colour: 'red' })
    assert.equal(calls.length, 2)
    // …and that one, a public read with something in it, is kept as before.
    await collections.getSettings('c1', { settingGroup: 'theme' })
    assert.equal(calls.length, 2)
  })

  test('requestWithOptions: a GET answered 204 is null too, never a SyntaxError', async () => {
    answer = () => [204, null]
    assert.equal(await requestWithOptions('/public/collection/c1/settings/theme', { method: 'GET' }), null)
  })

  // ── 2. products.admin.refresh ────────────────────────────────────────────────────────────────────────────
  // api/admin/collectionAdmin/products.js: `response.send({ success: true })`.

  test('products.admin.refresh hands back what the route answers', async () => {
    answer = () => [200, { success: true }]
    assert.deepEqual(await products.admin.refresh('p1', { collectionId: 'c1' }), { success: true })
    assert.equal(calls[0].path, '/admin/collection/c1/products/p1/refresh')
  })

  // ── 3. A tag or serial code nobody has claimed ─────────────────────────────────────────────────────
  // api/public/collection/product/proofs/index.js: the read answers a proof with no userId, values,
  // createdAt or tokenId.

  test('proofs.get of an unclaimed tag: no owner, values, token or date, and code that allows for it runs', async () => {
    answer = () => [200, { id: '12-AB3', claimSetId: '12', code: 'AB3', collectionId: 'c1', productId: 'p1', virtual: true, transient: true, claimable: true }]
    const proof = await proofs.get('12-AB3', { collectionId: 'c1', productId: 'p1' })
    assert.equal(proof.userId, undefined)
    assert.equal(proof.values?.colour, undefined)
    assert.equal(proof.createdAt, undefined)
    assert.equal(proof.tokenId, undefined)
    assert.equal(proof.transient, true)
  })

  // ── 5. app.records.admin.upsert with singletonPer ────────────────────────────────────────────────────────
  // services/pg/AppRecords.js upsertRecord: singletonPer (+ its anchor) is the lookup, before ref.

  test('app.records.admin.upsert sends singletonPer, with no ref needed', async () => {
    answer = () => [200, { id: 'r1', created: true }]
    await app.records.admin.upsert({ collectionId: 'c1', appId: 'a1', recordType: 'care', singletonPer: 'product', productId: 'p1', data: { wash: '30' } })
    assert.equal(calls[0].path, '/admin/collection/c1/app/a1/records/upsert')
    assert.deepEqual(calls[0].body, { recordType: 'care', singletonPer: 'product', productId: 'p1', data: { wash: '30' } })
  })

  // ── 6. A claim changes the proof: the kept read of the proof goes ──────────────────────────────────

  test('proofs.claim clears the kept read of that proof', async () => {
    let owner: string | undefined
    answer = (call) => {
      if (call.method === 'PUT') owner = 'u1'
      return [200, { id: 'x1', collectionId: 'c1', productId: 'p1', claimable: !owner, ...(owner ? { userId: owner } : {}) }]
    }
    const at = { collectionId: 'c1', productId: 'p1' }
    assert.equal((await proofs.get('x1', at)).userId, undefined)
    await proofs.get('x1', at)
    assert.equal(calls.length, 1, 'the public read of a proof is kept (30 seconds)')
    await proofs.claim('x1', { ...at, data: { purchaseDate: '2026-02-17' } })
    assert.equal(calls[1].path, '/public/collection/c1/product/p1/proof/x1/claim')
    assert.equal((await proofs.get('x1', at)).userId, 'u1', 'the read after a claim asks again')
    assert.equal(calls.length, 3)
  })

  test('proofs.claim leaves the kept reads of other proofs alone', async () => {
    answer = (call) => [200, { id: call.path.split('/')[7], collectionId: 'c1', productId: 'p1' }]
    const at = { collectionId: 'c1', productId: 'p1' }
    await proofs.get('x1', at)
    await proofs.get('x10', at)
    await proofs.claim('x1', at)
    await proofs.get('x10', at)
    assert.deepEqual(calls.map((c) => `${c.method} ${c.path.split('/proof/')[1]}`), ['GET x1', 'GET x10', 'PUT x1/claim'])
  })

  test('proofs.updateValues clears the kept read of that proof too', async () => {
    let colour = 'red'
    answer = (call) => {
      if (call.method === 'PUT') colour = call.body.colour
      return [200, { id: 'x1', collectionId: 'c1', productId: 'p1', values: { colour } }]
    }
    const at = { collectionId: 'c1', productId: 'p1' }
    assert.equal((await proofs.get('x1', at)).values?.colour, 'red')
    await proofs.updateValues('x1', { ...at, values: { colour: 'blue' } })
    assert.equal((await proofs.get('x1', at)).values?.colour, 'blue')
  })

  // ── 7. What a claim sends ──────────────────────────────────────────────────────────────────────────
  // The claim routes read `request.body.data` and `request.body.comms`, nothing else.

  test('proofs.claim and claimProduct send data and comms, as the routes read them', async () => {
    await proofs.claim('x1', { collectionId: 'c1', productId: 'p1', data: { store: 'Target' } })
    await proofs.claimProduct({ collectionId: 'c1', productId: 'p1', data: { store: 'Target' } })
    await proofs.claimProduct({ collectionId: 'c1', productId: 'p1' })
    assert.deepEqual(calls.map((c) => [c.path, c.body]), [
      ['/public/collection/c1/product/p1/proof/x1/claim', { data: { store: 'Target' } }],
      ['/public/collection/c1/product/p1/proof/claim', { data: { store: 'Target' } }],
      ['/public/collection/c1/product/p1/proof/claim', {}],
    ])
  })
})

// ── The types, checked by the compiler ───────────────────────────────────────────────────────────────
// The tests above run without type-checking, so what a type allows and refuses is checked here: the lines
// below must compile, and each line under `@ts-expect-error` must not.

describe('SDK 3 types agree with what the API answers and reads', () => {
  test('what the types allow, and what they refuse', () => {
    const index = path.resolve(__dirname, '..', 'src', 'index').replace(/\\/g, '/')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sl-agree-'))
    const file = path.join(dir, 'use.ts')
    fs.writeFileSync(file, [
      `import { ai, app, products, collections } from '${index}'`,
      `import type { Proof, MatchedAt, ResolveAllOptions, RecordUpsertInput, UploadPolicyConfig, UploadTokenPolicy, ProofClaimInput, ProofInput } from '${index}'`,
      'export async function use(c: string) {',
      // 1. a settings group may not exist
      "  const group = await collections.getSettings(c, { settingGroup: 'theme' })",
      '  // @ts-expect-error null where the group does not exist',
      '  group.id',
      // 2. products.admin.refresh answers { success: true }, not the product
      "  const done: { success: true } = await products.admin.refresh('p1', { collectionId: c })",
      '  // @ts-expect-error it is not the product',
      '  done.name',
      // 3. An unclaimed tag is a Proof
      "  const tag: Proof = { id: '12-AB3', collectionId: c, productId: 'p1', claimable: true, virtual: true, transient: true }",
      '  // @ts-expect-error values may be absent',
      '  tag.values.colour',
      '  // @ts-expect-error so may the owner',
      '  tag.userId.length',
      '  // @ts-expect-error and the date',
      '  tag.createdAt.length',
      '  // @ts-expect-error and the token',
      '  tag.tokenId.length',
      // 4. matchedAt and tiers: the six the server answers
      "  const all: MatchedAt[] = ['rule', 'proof', 'batch', 'variant', 'product', 'collection']",
      '  // @ts-expect-error never answered',
      "  const facet: MatchedAt = 'facet'",
      '  // @ts-expect-error never answered',
      "  const universal: MatchedAt = 'universal'",
      "  const tiers: ResolveAllOptions['tiers'] = ['rule', 'collection']",
      '  // @ts-expect-error not a tier',
      "  const noTier: ResolveAllOptions['tiers'] = ['facet']",
      // 5. singletonPer on upsert
      "  const one: RecordUpsertInput = { recordType: 'care', singletonPer: 'product', productId: 'p1' }",
      '  // @ts-expect-error one of the five the server knows',
      "  const shelf: RecordUpsertInput = { ref: 'x', singletonPer: 'shelf' }",
      // 7. what a claim and a create read
      "  const claim: ProofClaimInput = { data: { purchaseDate: '2026-02-17' } }",
      '  // @ts-expect-error a field beside data is not stored',
      "  const loose: ProofClaimInput = { purchaseDate: '2026-02-17' }",
      '  // @ts-expect-error never read by the create route',
      '  const made: ProofInput = { virtual: true }',
      // 8. the upload policy can be private
      '  const policy: UploadPolicyConfig = { enabled: true, private: true }',
      "  const granted: UploadTokenPolicy = { requireLevel: 'anonymous', allowedMimeTypes: ['image/*'], maxFileSizeBytes: 1, reviewRequired: true, productId: null, proofId: null, private: true }",
      // 9. the public list of records takes no status; the business's does (lists.json in the API)
      "  await app.records.list({ collectionId: c, appId: 'faq', recordType: 'q', at: '2026-12-27T00:00:00Z' })",
      "  await app.records.admin.list({ collectionId: c, appId: 'faq', status: 'draft', includeScheduled: true })",
      '  // @ts-expect-error refused with 400 UNKNOWN_PARAMETER',
      "  await app.records.list({ collectionId: c, appId: 'faq', status: 'active' })",
      '  // @ts-expect-error and so is this',
      "  await app.records.list({ collectionId: c, appId: 'faq', includeExpired: true })",
      // 10. an AI message is made of the pieces docs/ai.md shows, which are the ones the API passes on
      "  await ai.chat.responses.admin.create({ collectionId: c, input: [{ role: 'user', content: [{ type: 'input_text', text: 'Read this.' }, { type: 'input_image', image_url: 'data:image/png;base64,AA==' }] }] })",
      '}',
      '',
    ].join('\n'))
    try {
      const program = ts.createProgram([file], {
        noEmit: true, strict: true, skipLibCheck: true, target: ts.ScriptTarget.ES2020,
        module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.NodeJs, esModuleInterop: true,
      })
      const found = ts.getPreEmitDiagnostics(program)
        .filter((d) => d.file && path.resolve(d.file.fileName) === path.resolve(file))
        .map((d) => `line ${d.file!.getLineAndCharacterOfPosition(d.start!).line + 1}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`)
      assert.deepEqual(found, [])
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
